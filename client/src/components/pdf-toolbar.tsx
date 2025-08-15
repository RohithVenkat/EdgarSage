import { useState, useEffect } from "react";
import { usePDFSearch } from "@/hooks/use-pdf-search";
import { Download, Printer, Search, ChevronUp, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";

interface PDFToolbarProps {
  filing: any;
  company: any;
}

export function PDFToolbar({ filing, company }: PDFToolbarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightFinancials, setHighlightFinancials] = useState(true);
  const [highlightEbitda, setHighlightEbitda] = useState(true);
  const [highlightGuidance, setHighlightGuidance] = useState(true);
  
  const { toast } = useToast();
  const { searchResults, currentMatch, totalMatches, searchNext, searchPrevious, clearSearch } = usePDFSearch(searchQuery);
  
  // Send search query to PDF iframe
  useEffect(() => {
    if (searchQuery) {
      const iframe = document.querySelector('[data-testid="pdf-iframe"]') as HTMLIFrameElement;
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          type: 'search',
          query: searchQuery
        }, '*');
      }
    }
  }, [searchQuery]);

  const handleDownload = async () => {
    try {
      const response = await fetch(`/api/filings/${filing.id}/download`);
      if (!response.ok) throw new Error("Download failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filing.accessionNumber}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download started",
        description: "PDF is being downloaded",
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Could not download the PDF file",
        variant: "destructive",
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleClearHighlights = () => {
    setHighlightFinancials(false);
    setHighlightEbitda(false);
    setHighlightGuidance(false);
    clearSearch();
    setSearchQuery("");
  };

  return (
    <div className="border-b border-gray-200 p-4 bg-gray-50" data-testid="pdf-toolbar">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <h3 className="text-lg font-semibold text-gray-900" data-testid="text-filing-title">
            {company?.name} - {filing?.title}
          </h3>
          <span className="bg-gray-100 px-2 py-1 rounded text-xs text-gray-600" data-testid="text-pages-count">
            {filing?.pages || 156} pages
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            data-testid="button-pdf-download"
          >
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            data-testid="button-print"
          >
            <Printer className="w-4 h-4 mr-2" />
            Printer
          </Button>
        </div>
      </div>

      {/* PDF Search Bar */}
      <div className="flex items-center space-x-4 mb-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            type="text"
            placeholder="Search within document..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-20"
            data-testid="input-pdf-search"
          />
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-500" data-testid="text-search-results">
            {searchQuery && totalMatches > 0 ? `${currentMatch} of ${totalMatches} matches` : ''}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={searchPrevious}
            disabled={!searchQuery || totalMatches === 0}
            data-testid="button-previous-match"
          >
            <ChevronUp className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={searchNext}
            disabled={!searchQuery || totalMatches === 0}
            data-testid="button-next-match"
          >
            <ChevronDown className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Highlight Controls */}
      <div className="flex items-center space-x-4" data-testid="highlight-controls">
        <span className="text-sm font-medium text-gray-700">Auto-Highlights:</span>
        
        <label className="flex items-center space-x-2">
          <Checkbox
            checked={highlightFinancials}
            onCheckedChange={(checked) => setHighlightFinancials(checked === true)}
            data-testid="checkbox-highlight-financials"
          />
          <span className="text-sm text-gray-600">Financial Statements</span>
          <div className="w-3 h-3 bg-yellow-300 rounded-full"></div>
        </label>
        
        <label className="flex items-center space-x-2">
          <Checkbox
            checked={highlightEbitda}
            onCheckedChange={(checked) => setHighlightEbitda(checked === true)}
            data-testid="checkbox-highlight-ebitda"
          />
          <span className="text-sm text-gray-600">EBITDA</span>
          <div className="w-3 h-3 bg-green-300 rounded-full"></div>
        </label>
        
        <label className="flex items-center space-x-2">
          <Checkbox
            checked={highlightGuidance}
            onCheckedChange={(checked) => setHighlightGuidance(checked === true)}
            data-testid="checkbox-highlight-guidance"
          />
          <span className="text-sm text-gray-600">Guidance</span>
          <div className="w-3 h-3 bg-purple-300 rounded-full"></div>
        </label>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClearHighlights}
          className="text-primary hover:text-blue-700"
          data-testid="button-clear-highlights"
        >
          Clear All
        </Button>
      </div>
    </div>
  );
}
