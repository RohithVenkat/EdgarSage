import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BookmarkItem {
  id: string;
  title: string;
  page: number;
  isHighlighted?: boolean;
  children?: BookmarkItem[];
}

interface BookmarkSidebarProps {
  onBookmarkJump: (page: number) => void;
  currentPage: number;
}

const mockBookmarks: BookmarkItem[] = [
  { id: "1", title: "Cover Page", page: 1 },
  { id: "2", title: "Table of Contents", page: 5 },
  { id: "3", title: "Business Overview", page: 23 },
  { id: "4", title: "Risk Factors", page: 45 },
  { id: "5", title: "Management Discussion", page: 67 },
  {
    id: "6",
    title: "Financial Statements",
    page: 89,
    isHighlighted: true,
    children: [
      { id: "6a", title: "Income Statement", page: 91 },
      { id: "6b", title: "Balance Sheet", page: 93 },
      { id: "6c", title: "Cash Flow Statement", page: 95 },
    ],
  },
  { id: "7", title: "Notes to Financial Statements", page: 120 },
  { id: "8", title: "Exhibits", page: 145 },
];

export function BookmarkSidebar({ onBookmarkJump, currentPage }: BookmarkSidebarProps) {
  const isCurrentPage = (page: number) => {
    return Math.abs(currentPage - page) <= 2; // Within 2 pages
  };

  return (
    <div className="w-64 border-r border-gray-200 bg-gray-50 overflow-y-auto" data-testid="bookmark-sidebar">
      <div className="p-4">
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Document Bookmarks</h4>
        <nav className="space-y-1">
          {mockBookmarks.map((bookmark) => (
            <div key={bookmark.id}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onBookmarkJump(bookmark.page)}
                className={cn(
                  "w-full justify-start px-3 py-2 text-sm transition-colors",
                  isCurrentPage(bookmark.page)
                    ? "text-primary bg-blue-50 font-medium"
                    : "text-gray-700 hover:bg-gray-100",
                  bookmark.isHighlighted && "bg-yellow-50"
                )}
                data-testid={`bookmark-${bookmark.id}`}
              >
                <Bookmark className="w-3 h-3 mr-2" />
                {bookmark.title}
              </Button>
              
              {bookmark.children && (
                <div className="ml-4 mt-1 space-y-1">
                  {bookmark.children.map((child) => (
                    <Button
                      key={child.id}
                      variant="ghost"
                      size="sm"
                      onClick={() => onBookmarkJump(child.page)}
                      className={cn(
                        "w-full justify-start px-3 py-1.5 text-xs transition-colors",
                        isCurrentPage(child.page)
                          ? "text-primary bg-blue-50"
                          : "text-gray-600 hover:bg-gray-100"
                      )}
                      data-testid={`bookmark-${child.id}`}
                    >
                      {child.title}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
