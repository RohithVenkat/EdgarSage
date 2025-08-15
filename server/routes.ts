import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSearchSchema } from "@shared/schema";
import { z } from "zod";

// SEC EDGAR API base URLs
const EDGAR_BASE_URL = "https://data.sec.gov";
const COMPANY_TICKERS_URL = "https://www.sec.gov/files/company_tickers.json";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set required headers for SEC API access
  const secHeaders = {
    'User-Agent': 'SEC Filing Analyzer (your-email@example.com)', // SEC requires user agent
    'Accept-Encoding': 'gzip, deflate',
    'Host': 'data.sec.gov'
  };

  // Search for company filings
  app.post("/api/search", async (req, res) => {
    try {
      const searchData = insertSearchSchema.parse(req.body);
      const { ticker, include10K, include10Q } = searchData;

      // First, get company information using SEC API
      const tickersResponse = await fetch(COMPANY_TICKERS_URL, {
        headers: secHeaders
      });
      
      if (!tickersResponse.ok) {
        throw new Error("Failed to fetch company tickers");
      }

      const tickersData = await tickersResponse.json();
      const company = Object.values(tickersData).find((c: any) => 
        c.ticker.toLowerCase() === ticker.toLowerCase()
      ) as any;

      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }

      // Create or update company in storage
      let storedCompany = await storage.getCompanyByCik(company.cik_str.toString().padStart(10, '0'));
      if (!storedCompany) {
        storedCompany = await storage.createCompany({
          ticker: company.ticker,
          name: company.title,
          cik: company.cik_str.toString().padStart(10, '0'),
          sector: null,
          industry: null,
        });
      }

      // Fetch filings from SEC API
      const cik = company.cik_str.toString().padStart(10, '0');
      const filingsUrl = `${EDGAR_BASE_URL}/submissions/CIK${cik}.json`;
      
      const filingsResponse = await fetch(filingsUrl, {
        headers: secHeaders
      });

      if (!filingsResponse.ok) {
        throw new Error("Failed to fetch filings");
      }

      const filingsData = await filingsResponse.json();
      const filings = filingsData.filings.recent;

      // Filter for 10-K and 10-Q filings
      const relevantFilings = [];
      for (let i = 0; i < filings.form.length; i++) {
        const formType = filings.form[i];
        if ((include10K && formType === '10-K') || (include10Q && formType === '10-Q')) {
          const accessionNumber = filings.accessionNumber[i];
          const filingDate = new Date(filings.filingDate[i]);
          const reportDate = filings.reportDate[i] ? new Date(filings.reportDate[i]) : null;
          
          // Check if filing already exists
          let existingFiling = await storage.getFilingByAccessionNumber(accessionNumber);
          
          if (!existingFiling) {
            const documentUrl = `${EDGAR_BASE_URL}/Archives/edgar/data/${company.cik_str}/${accessionNumber.replace(/-/g, '')}/${accessionNumber}.txt`;
            const htmlUrl = `${EDGAR_BASE_URL}/Archives/edgar/data/${company.cik_str}/${accessionNumber.replace(/-/g, '')}/${accessionNumber}-index.html`;
            
            existingFiling = await storage.createFiling({
              companyId: storedCompany.id,
              accessionNumber,
              formType,
              filingDate,
              reportDate,
              fiscalYear: filings.fy?.[i]?.toString() || null,
              fiscalPeriod: filings.fp?.[i] || null,
              documentUrl,
              htmlUrl,
              size: filings.size?.[i] || null,
              pages: null,
              title: `${formType} - ${formType === '10-K' ? 'Annual' : 'Quarterly'} Report ${filings.fy?.[i] || ''}`,
            });
          }
          
          relevantFilings.push(existingFiling);
        }
      }

      // Sort by filing date (most recent first)
      relevantFilings.sort((a, b) => new Date(b.filingDate).getTime() - new Date(a.filingDate).getTime());

      // Save search
      const search = await storage.createSearch({
        ...searchData,
        results: relevantFilings,
      });

      res.json({
        company: storedCompany,
        filings: relevantFilings,
        searchId: search.id
      });

    } catch (error) {
      console.error("Search error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to search filings" 
      });
    }
  });

  // Get filing details
  app.get("/api/filings/:id", async (req, res) => {
    try {
      const filing = await storage.getFiling(req.params.id);
      if (!filing) {
        return res.status(404).json({ message: "Filing not found" });
      }
      res.json(filing);
    } catch (error) {
      res.status(500).json({ message: "Failed to get filing" });
    }
  });

  // Download filing document
  app.get("/api/filings/:id/download", async (req, res) => {
    try {
      const filing = await storage.getFiling(req.params.id);
      if (!filing) {
        return res.status(404).json({ message: "Filing not found" });
      }

      const documentResponse = await fetch(filing.documentUrl, {
        headers: {
          ...secHeaders,
          'Accept': '*/*'
        },
        redirect: 'follow'
      });

      if (!documentResponse.ok) {
        console.error(`Failed to fetch document: ${documentResponse.status} ${documentResponse.statusText}`);
        throw new Error(`SEC server returned ${documentResponse.status}`);
      }

      const document = await documentResponse.text();
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename="${filing.accessionNumber}.txt"`);
      res.send(document);

    } catch (error) {
      console.error('Download error:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to download filing" });
    }
  });

  // Batch download filings
  app.post("/api/filings/batch-download", async (req, res) => {
    try {
      const { filingIds } = req.body;
      
      if (!Array.isArray(filingIds) || filingIds.length === 0) {
        return res.status(400).json({ message: "Invalid filing IDs" });
      }

      const JSZip = await import('jszip');
      const zip = new JSZip.default();

      for (const filingId of filingIds) {
        const filing = await storage.getFiling(filingId);
        if (filing) {
          try {
            const documentResponse = await fetch(filing.documentUrl, {
              headers: {
                ...secHeaders,
                'Accept': '*/*'
              },
              redirect: 'follow'
            });
            
            if (documentResponse.ok) {
              const document = await documentResponse.text();
              zip.file(`${filing.accessionNumber}.txt`, document);
            }
          } catch (error) {
            console.error(`Failed to fetch filing ${filingId}:`, error);
          }
        }
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
      
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="sec-filings.zip"');
      res.send(zipBuffer);

    } catch (error) {
      res.status(500).json({ message: "Failed to create batch download" });
    }
  });

  // Get company by ticker
  app.get("/api/companies/:ticker", async (req, res) => {
    try {
      const company = await storage.getCompanyByTicker(req.params.ticker);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      res.status(500).json({ message: "Failed to get company" });
    }
  });

  // Get recent searches
  app.get("/api/searches", async (req, res) => {
    try {
      const searches = await storage.getRecentSearches(10);
      res.json(searches);
    } catch (error) {
      res.status(500).json({ message: "Failed to get searches" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
