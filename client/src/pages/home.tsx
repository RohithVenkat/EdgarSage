import { useState } from "react";
import { SearchSection } from "@/components/search-section";
import { CompanyInfo } from "@/components/company-info";
import { FilingsResults } from "@/components/filings-results";
import { PDFViewer } from "@/components/pdf-viewer";
import { ChartLine, Settings, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const [selectedFiling, setSelectedFiling] = useState<any>(null);
  const [searchResults, setSearchResults] = useState<any>(null);

  return (
    <div className="min-h-screen bg-gray-50 font-inter">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4" data-testid="main-header">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-primary text-white p-2 rounded-lg">
              <ChartLine className="text-xl" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">SEC EDGAR Analyzer</h1>
              <p className="text-sm text-gray-600">Financial filings research platform</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" data-testid="button-settings">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
            <Button variant="default" size="sm" data-testid="button-help">
              <HelpCircle className="w-4 h-4 mr-2" />
              Help
            </Button>
          </div>
        </div>
      </header>

      <div className="flex h-screen overflow-hidden">
        {/* Left Panel - Search and Results */}
        <div className="w-full lg:w-2/5 xl:w-1/3 bg-white border-r border-gray-200 flex flex-col" data-testid="left-panel">
          <SearchSection onSearchResults={setSearchResults} />
          
          {searchResults?.company && (
            <CompanyInfo company={searchResults.company} />
          )}
          
          {searchResults?.filings && (
            <FilingsResults 
              filings={searchResults.filings} 
              onFilingSelect={setSelectedFiling}
              selectedFiling={selectedFiling}
            />
          )}
        </div>

        {/* Right Panel - PDF Viewer */}
        <div className="hidden lg:flex flex-1 flex-col bg-white" data-testid="right-panel">
          <PDFViewer 
            filing={selectedFiling}
            company={searchResults?.company}
          />
        </div>
      </div>
    </div>
  );
}
