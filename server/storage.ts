import { type Company, type Filing, type Search, type InsertCompany, type InsertFiling, type InsertSearch } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Company methods
  getCompany(id: string): Promise<Company | undefined>;
  getCompanyByTicker(ticker: string): Promise<Company | undefined>;
  getCompanyByCik(cik: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  
  // Filing methods
  getFiling(id: string): Promise<Filing | undefined>;
  getFilingsByCompanyId(companyId: string): Promise<Filing[]>;
  getFilingByAccessionNumber(accessionNumber: string): Promise<Filing | undefined>;
  createFiling(filing: InsertFiling): Promise<Filing>;
  createMultipleFilings(filings: InsertFiling[]): Promise<Filing[]>;
  
  // Search methods
  createSearch(search: InsertSearch): Promise<Search>;
  getRecentSearches(limit?: number): Promise<Search[]>;
}

export class MemStorage implements IStorage {
  private companies: Map<string, Company>;
  private filings: Map<string, Filing>;
  private searches: Map<string, Search>;

  constructor() {
    this.companies = new Map();
    this.filings = new Map();
    this.searches = new Map();
  }

  async getCompany(id: string): Promise<Company | undefined> {
    return this.companies.get(id);
  }

  async getCompanyByTicker(ticker: string): Promise<Company | undefined> {
    return Array.from(this.companies.values()).find(
      (company) => company.ticker.toLowerCase() === ticker.toLowerCase(),
    );
  }

  async getCompanyByCik(cik: string): Promise<Company | undefined> {
    return Array.from(this.companies.values()).find(
      (company) => company.cik === cik,
    );
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const id = randomUUID();
    const company: Company = {
      ...insertCompany,
      id,
      createdAt: new Date(),
      sector: insertCompany.sector ?? null,
      industry: insertCompany.industry ?? null,
    };
    this.companies.set(id, company);
    return company;
  }

  async getFiling(id: string): Promise<Filing | undefined> {
    return this.filings.get(id);
  }

  async getFilingsByCompanyId(companyId: string): Promise<Filing[]> {
    return Array.from(this.filings.values()).filter(
      (filing) => filing.companyId === companyId,
    );
  }

  async getFilingByAccessionNumber(accessionNumber: string): Promise<Filing | undefined> {
    return Array.from(this.filings.values()).find(
      (filing) => filing.accessionNumber === accessionNumber,
    );
  }

  async createFiling(insertFiling: InsertFiling): Promise<Filing> {
    const id = randomUUID();
    const filing: Filing = {
      ...insertFiling,
      id,
      createdAt: new Date(),
      title: insertFiling.title ?? null,
      size: insertFiling.size ?? null,
      pages: insertFiling.pages ?? null,
      reportDate: insertFiling.reportDate ?? null,
      fiscalYear: insertFiling.fiscalYear ?? null,
      fiscalPeriod: insertFiling.fiscalPeriod ?? null,
      htmlUrl: insertFiling.htmlUrl ?? null,
    };
    this.filings.set(id, filing);
    return filing;
  }

  async createMultipleFilings(insertFilings: InsertFiling[]): Promise<Filing[]> {
    const filings = insertFilings.map((insertFiling) => {
      const id = randomUUID();
      const filing: Filing = {
        ...insertFiling,
        id,
        createdAt: new Date(),
        title: insertFiling.title ?? null,
        size: insertFiling.size ?? null,
        pages: insertFiling.pages ?? null,
        reportDate: insertFiling.reportDate ?? null,
        fiscalYear: insertFiling.fiscalYear ?? null,
        fiscalPeriod: insertFiling.fiscalPeriod ?? null,
        htmlUrl: insertFiling.htmlUrl ?? null,
      };
      this.filings.set(id, filing);
      return filing;
    });
    return filings;
  }

  async createSearch(insertSearch: InsertSearch): Promise<Search> {
    const id = randomUUID();
    const search: Search = {
      ...insertSearch,
      id,
      createdAt: new Date(),
      results: insertSearch.results ?? null,
      include10K: insertSearch.include10K ?? null,
      include10Q: insertSearch.include10Q ?? null,
    };
    this.searches.set(id, search);
    return search;
  }

  async getRecentSearches(limit = 10): Promise<Search[]> {
    return Array.from(this.searches.values())
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }
}

export const storage = new MemStorage();
