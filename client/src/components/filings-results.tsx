import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download, Eye, Filter, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Filing {
  id: string;
  formType: string;
  title: string;
  filingDate: string;
  reportDate?: string;
  accessionNumber: string;
  fiscalYear?: string;
}

interface FilingsResultsProps {
  filings: Filing[];
  onFilingSelect: (filing: Filing) => void;
  selectedFiling?: Filing | null;
}

export function FilingsResults({ filings, onFilingSelect, selectedFiling }: FilingsResultsProps) {
  const [visibleCount, setVisibleCount] = useState(10);
  const { toast } = useToast();

  const downloadMutation = useMutation({
    mutationFn: async (filingId: string) => {
      const response = await fetch(`/api/filings/${filingId}/download`);
      if (!response.ok) {
        throw new Error("Failed to download filing");
      }
      return response.blob();
    },
    onSuccess: (blob, filingId) => {
      const filing = filings.find(f => f.id === filingId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${filing?.accessionNumber}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Download started",
        description: "Filing document is being downloaded",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Download failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const batchDownloadMutation = useMutation({
    mutationFn: async () => {
      const filingIds = filings.slice(0, visibleCount).map(f => f.id);
      const response = await fetch('/api/filings/batch-download', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filingIds }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to create batch download");
      }
      
      return response.blob();
    },
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'sec-filings.zip';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Batch download started",
        description: "ZIP file with filings is being downloaded",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Batch download failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFilingSelect = (filing: Filing) => {
    onFilingSelect(filing);
  };

  const handleIndividualDownload = (e: React.MouseEvent, filingId: string) => {
    e.stopPropagation();
    downloadMutation.mutate(filingId);
  };

  const handleViewFiling = (e: React.MouseEvent, filing: Filing) => {
    e.stopPropagation();
    onFilingSelect(filing);
  };

  const handleBatchDownload = () => {
    batchDownloadMutation.mutate();
  };

  const handleLoadMore = () => {
    setVisibleCount(prev => Math.min(prev + 10, filings.length));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col" data-testid="filings-results">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            SEC Filings{" "}
            <span className="text-sm font-normal text-gray-500" data-testid="text-filings-count">
              ({filings.length} found)
            </span>
          </h3>
          <div className="flex items-center space-x-2">
            <Button
              variant="default"
              size="sm"
              onClick={handleBatchDownload}
              disabled={batchDownloadMutation.isPending}
              className="bg-accent hover:bg-yellow-600"
              data-testid="button-batch-download"
            >
              <Download className="w-4 h-4 mr-1" />
              Batch Download
            </Button>
            <Button variant="outline" size="sm" data-testid="button-filter">
              <Filter className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filings.slice(0, visibleCount).map((filing) => (
          <div
            key={filing.id}
            className={cn(
              "border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer",
              selectedFiling?.id === filing.id && "bg-blue-50 border-blue-200"
            )}
            onClick={() => handleFilingSelect(filing)}
            data-testid={`filing-item-${filing.id}`}
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <span
                    className={cn(
                      "px-2 py-1 rounded text-xs font-medium text-white",
                      filing.formType === "10-K" ? "bg-primary" : "bg-success"
                    )}
                  >
                    {filing.formType}
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {filing.title}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => handleIndividualDownload(e, filing.id)}
                    disabled={downloadMutation.isPending}
                    data-testid={`button-download-${filing.id}`}
                  >
                    <Download className="w-4 h-4 text-gray-400 hover:text-primary" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => handleViewFiling(e, filing)}
                    data-testid={`button-view-${filing.id}`}
                  >
                    <Eye className="w-4 h-4 text-gray-400 hover:text-primary" />
                  </Button>
                </div>
              </div>
              <div className="text-sm text-gray-600 mb-2">
                <span>Filed: {formatDate(filing.filingDate)}</span>
                {filing.reportDate && (
                  <>
                    <span className="mx-2">•</span>
                    <span>Report Date: {formatDate(filing.reportDate)}</span>
                  </>
                )}
              </div>
              <div className="text-xs text-gray-500">
                <span>Accession No: {filing.accessionNumber}</span>
              </div>
            </div>
          </div>
        ))}

        {visibleCount < filings.length && (
          <div className="p-4 text-center">
            <Button
              variant="ghost"
              onClick={handleLoadMore}
              data-testid="button-load-more"
            >
              Load More Filings <ChevronDown className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
