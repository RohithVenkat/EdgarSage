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
            // Build proper SEC document URLs using the viewer interface
            const cikFormatted = company.cik_str.toString().padStart(10, '0');
            const accessionFormatted = accessionNumber.replace(/-/g, '');
            
            // Use SEC's document viewer which is more reliable
            const documentUrl = `https://www.sec.gov/Archives/edgar/data/${cikFormatted}/${accessionFormatted}/${accessionNumber}-index.htm`;
            const htmlUrl = documentUrl;
            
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

      // Try the primary document URL first, then fallback to index
      let documentResponse;
      let document;
      
      try {
        documentResponse = await fetch(filing.documentUrl, {
          headers: {
            ...secHeaders,
            'Accept': 'text/html,application/xhtml+xml,text/plain,*/*'
          },
          redirect: 'follow'
        });
        
        if (documentResponse.ok) {
          document = await documentResponse.text();
        } else {
          throw new Error(`Primary document not available: ${documentResponse.status}`);
        }
      } catch (error) {
        console.log('Primary document failed, trying alternative access method');
        // Fallback: create a simple document view with filing metadata
        document = `
SEC FILING: ${filing.title}
Company: ${filing.companyId}
Form Type: ${filing.formType}
Filing Date: ${filing.filingDate}
Accession Number: ${filing.accessionNumber}

Document not directly accessible. Please visit SEC.gov to view the full filing.
Direct link: ${filing.documentUrl}
        `;
      }
      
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

      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();

      for (const filingId of filingIds) {
        const filing = await storage.getFiling(filingId);
        if (filing) {
          try {
            const documentResponse = await fetch(filing.documentUrl, {
              headers: {
                ...secHeaders,
                'Accept': 'text/html,application/xhtml+xml,text/plain,*/*'
              },
              redirect: 'follow'
            });
            
            if (documentResponse.ok) {
              const document = await documentResponse.text();
              zip.file(`${filing.accessionNumber}.txt`, document);
            } else {
              // Add a placeholder file with filing info if document not accessible
              const placeholderContent = `SEC FILING INFORMATION\n\nTitle: ${filing.title}\nForm Type: ${filing.formType}\nFiling Date: ${new Date(filing.filingDate).toLocaleDateString()}\nAccession Number: ${filing.accessionNumber}\n\nDocument not directly accessible.\nPlease visit SEC.gov to view the full filing.`;
              zip.file(`${filing.accessionNumber}_info.txt`, placeholderContent);
            }
          } catch (error) {
            console.error(`Failed to fetch filing ${filingId}:`, error);
            // Add error info file
            const errorContent = `Error accessing SEC filing: ${filing.accessionNumber}\nReason: ${error instanceof Error ? error.message : 'Unknown error'}`;
            zip.file(`${filing.accessionNumber}_error.txt`, errorContent);
          }
        }
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
      
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="sec-filings.zip"');
      res.send(zipBuffer);

    } catch (error) {
      console.error('Batch download error:', error);
      res.status(500).json({ message: "Failed to create batch download" });
    }
  });

  // Proxy SEC document for PDF viewing (to avoid CORS issues)
  app.get("/api/filings/:id/view", async (req, res) => {
    try {
      const filing = await storage.getFiling(req.params.id);
      if (!filing) {
        return res.status(404).json({ message: "Filing not found" });
      }

      // Try to fetch the document with better error handling
      let documentResponse;
      let document;
      
      try {
        documentResponse = await fetch(filing.documentUrl, {
          headers: {
            ...secHeaders,
            'Accept': 'text/html,application/xhtml+xml,text/plain,*/*'
          },
          redirect: 'follow'
        });
        
        if (documentResponse.ok) {
          document = await documentResponse.text();
        } else {
          throw new Error(`Document not available: ${documentResponse.status}`);
        }
      } catch (error) {
        // Create a fallback document with filing information
        document = `SEC FILING INFORMATION\n\nTitle: ${filing.title}\nForm Type: ${filing.formType}\nFiling Date: ${new Date(filing.filingDate).toLocaleDateString()}\nAccession Number: ${filing.accessionNumber}\n\nDocument not directly accessible from this server.\nPlease visit SEC.gov directly to view the full filing.`;
      }
      
      // Check if document is HTML or plain text
      let processedDocument;
      if (document.includes('<!DOCTYPE') || document.includes('<html') || document.includes('<HTML')) {
        // Document is HTML - enhance it with our styles
        processedDocument = document
          // Fix relative URLs to absolute URLs
          .replace(/src=\"\\//g, 'src=\"https://www.sec.gov/')
          .replace(/href=\"\\//g, 'href=\"https://www.sec.gov/')
          // Add our custom CSS for highlighting
          .replace('</head>', `
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; max-width: 100%; margin: 0 auto; padding: 20px; }
              .highlight-financials { background-color: #fef3c7 !important; padding: 2px 4px; border-radius: 3px; font-weight: bold; }
              .highlight-ebitda { background-color: #d1fae5 !important; padding: 2px 4px; border-radius: 3px; font-weight: bold; }
              .highlight-guidance { background-color: #e0e7ff !important; padding: 2px 4px; border-radius: 3px; font-weight: bold; }
              .search-highlight { background-color: #ff0 !important; padding: 1px 2px; }
              table { border-collapse: collapse; width: 100%; margin: 10px 0; }
              td, th { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; }
            </style>
            <script>
              window.addEventListener('DOMContentLoaded', function() {
                setTimeout(function() {
                  const body = document.body;
                  let html = body.innerHTML;
                  
                  // Financial statements highlighting
                  const financialTerms = ['CONSOLIDATED STATEMENTS OF INCOME', 'CONSOLIDATED BALANCE SHEETS', 'CONSOLIDATED STATEMENTS OF CASH FLOWS', 'INCOME STATEMENT', 'BALANCE SHEET', 'CASH FLOW STATEMENT', 'STATEMENT OF OPERATIONS'];
                  financialTerms.forEach(term => {
                    const regex = new RegExp('(' + term + ')', 'gi');
                    html = html.replace(regex, '<span class=\"highlight-financials\">$1</span>');
                  });
                  
                  // EBITDA highlighting
                  const ebitdaTerms = ['EBITDA', 'Earnings before interest, taxes, depreciation and amortization', 'Adjusted EBITDA', 'EBITDA margin'];
                  ebitdaTerms.forEach(term => {
                    const regex = new RegExp('(' + term + ')', 'gi');
                    html = html.replace(regex, '<span class=\"highlight-ebitda\">$1</span>');
                  });
                  
                  // Guidance highlighting
                  const guidanceTerms = ['forward-looking statements', 'guidance', 'outlook', 'expectations', 'projected', 'estimates', 'forecasts'];
                  guidanceTerms.forEach(term => {
                    const regex = new RegExp('(' + term + ')', 'gi');
                    html = html.replace(regex, '<span class=\"highlight-guidance\">$1</span>');
                  });
                  
                  body.innerHTML = html;
                }, 100);
              });
              
              // Search functionality
              window.addEventListener('message', function(event) {
                if (event.data.type === 'search' && event.data.query) {
                  const query = event.data.query;
                  const body = document.body;
                  let html = body.innerHTML;
                  
                  // Remove previous search highlights
                  html = html.replace(/<span class=\"search-highlight\">(.*?)<\\/span>/gi, '$1');
                  
                  // Add new search highlights
                  if (query.length > 2) {
                    const regex = new RegExp('(' + query.replace(/[.*+?^${}()|[\\\\]\\\\]/g, '\\\\\\\\$&') + ')', 'gi');
                    html = html.replace(regex, '<span class=\"search-highlight\">$1</span>');
                  }
                  
                  body.innerHTML = html;
                }
              });
            </script>
            </head>`);
      } else {
        // Document is plain text - convert to HTML format
        processedDocument = document.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }
      
      // For HTML documents, use the enhanced version with highlighting
      // For plain text, wrap in simple HTML structure
      if (!processedDocument.includes('<!DOCTYPE') && !processedDocument.includes('<html')) {
        processedDocument = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>${filing.title}</title>
          <style>
            body { 
              font-family: monospace; 
              white-space: pre-wrap; 
              padding: 20px; 
              line-height: 1.4; 
              background: #fff;
              color: #333;
            }
            .highlight-financials { 
              background-color: #fef3c7; 
              padding: 2px 4px;
              border-radius: 3px;
              font-weight: bold;
            }
            .highlight-ebitda { 
              background-color: #d1fae5; 
              padding: 2px 4px;
              border-radius: 3px;
              font-weight: bold;
            }
            .highlight-guidance { 
              background-color: #e0e7ff; 
              padding: 2px 4px;
              border-radius: 3px;
              font-weight: bold;
            }
            .search-highlight {
              background-color: #ff0;
              padding: 1px 2px;
            }
          </style>
        </head>
        <body>${processedDocument}</body>
        </html>
        `;
      }
      
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
      res.send(processedDocument);

    } catch (error) {
      console.error('View error:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to view filing" });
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
