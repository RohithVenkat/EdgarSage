import { PDFToolbar } from "@/components/pdf-toolbar";
import { BookmarkSidebar } from "@/components/bookmark-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  Maximize2,
  FileText 
} from "lucide-react";
import { useState } from "react";

interface PDFViewerProps {
  filing: any;
  company: any;
}

export function PDFViewer({ filing, company }: PDFViewerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages] = useState(156); // Mock value - in real app would come from PDF
  const [zoomLevel, setZoomLevel] = useState(100);

  if (!filing) {
    return (
      <div className="flex flex-1 items-center justify-center bg-gray-100" data-testid="pdf-viewer-empty">
        <div className="text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Document Selected</h3>
          <p className="text-gray-600">Select a filing from the left panel to view it here</p>
        </div>
      </div>
    );
  }

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(totalPages, prev + 1));
  };

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(200, prev + 25));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(50, prev - 25));
  };

  const handleFitToWidth = () => {
    setZoomLevel(100);
  };

  const handlePageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const page = parseInt(e.target.value);
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="flex flex-1 flex-col" data-testid="pdf-viewer">
      <PDFToolbar filing={filing} company={company} />
      
      <div className="flex flex-1 overflow-hidden">
        <BookmarkSidebar 
          onBookmarkJump={(page: number) => setCurrentPage(page)}
          currentPage={currentPage}
        />
        
        <div className="flex-1 bg-gray-100 flex flex-col">
          {/* PDF Content Area */}
          <div className="flex-1 overflow-auto p-4" data-testid="pdf-content">
            <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-lg overflow-hidden">
              {/* Mock PDF Page - In real app, this would be PDF.js canvas */}
              <div 
                className="w-full bg-white p-8 min-h-[800px] flex items-center justify-center border"
                style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
                data-testid="pdf-page"
              >
                <div className="text-center text-gray-600">
                  <FileText className="w-24 h-24 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-xl font-semibold mb-2">{filing.title}</h3>
                  <p className="text-sm mb-4">Page {currentPage} of {totalPages}</p>
                  <div className="max-w-md text-xs text-left bg-gray-50 p-4 rounded">
                    <p className="mb-2"><strong>Company:</strong> {company?.name}</p>
                    <p className="mb-2"><strong>Form Type:</strong> {filing.formType}</p>
                    <p className="mb-2"><strong>Filing Date:</strong> {new Date(filing.filingDate).toLocaleDateString()}</p>
                    <p><strong>Accession Number:</strong> {filing.accessionNumber}</p>
                  </div>
                  <p className="text-xs text-gray-500 mt-4">
                    In a production app, this would render the actual PDF content using PDF.js
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* PDF Navigation */}
          <div className="border-t border-gray-200 p-4 bg-white" data-testid="pdf-navigation">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  data-testid="button-previous-page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm text-gray-600 flex items-center space-x-2">
                  <span>Page</span>
                  <Input
                    type="number"
                    value={currentPage}
                    onChange={handlePageChange}
                    min={1}
                    max={totalPages}
                    className="w-16 px-2 py-1 text-center"
                    data-testid="input-current-page"
                  />
                  <span>of {totalPages}</span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  data-testid="button-next-page"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleZoomOut}
                  disabled={zoomLevel === 50}
                  data-testid="button-zoom-out"
                >
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <span className="text-sm text-gray-600 min-w-[3rem] text-center" data-testid="text-zoom-level">
                  {zoomLevel}%
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleZoomIn}
                  disabled={zoomLevel === 200}
                  data-testid="button-zoom-in"
                >
                  <ZoomIn className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleFitToWidth}
                  data-testid="button-fit-width"
                >
                  <Maximize2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
