import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, json, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticker: text("ticker").notNull().unique(),
  name: text("name").notNull(),
  cik: text("cik").notNull().unique(),
  sector: text("sector"),
  industry: text("industry"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const filings = pgTable("filings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").references(() => companies.id).notNull(),
  accessionNumber: text("accession_number").notNull().unique(),
  formType: text("form_type").notNull(),
  filingDate: timestamp("filing_date").notNull(),
  reportDate: timestamp("report_date"),
  fiscalYear: text("fiscal_year"),
  fiscalPeriod: text("fiscal_period"),
  documentUrl: text("document_url").notNull(),
  htmlUrl: text("html_url"),
  size: integer("size"),
  pages: integer("pages"),
  title: text("title"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const searches = pgTable("searches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticker: text("ticker").notNull(),
  include10K: boolean("include_10k").default(true),
  include10Q: boolean("include_10q").default(true),
  results: json("results"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
});

export const insertFilingSchema = createInsertSchema(filings).omit({
  id: true,
  createdAt: true,
});

export const insertSearchSchema = createInsertSchema(searches).omit({
  id: true,
  createdAt: true,
});

export type Company = typeof companies.$inferSelect;
export type Filing = typeof filings.$inferSelect;
export type Search = typeof searches.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type InsertFiling = z.infer<typeof insertFilingSchema>;
export type InsertSearch = z.infer<typeof insertSearchSchema>;
