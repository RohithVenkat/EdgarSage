import { useState, useEffect } from "react";

interface SearchResult {
  page: number;
  text: string;
  position: { x: number; y: number };
}

export function usePDFSearch(query: string) {
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [currentMatch, setCurrentMatch] = useState(0);
  const [totalMatches, setTotalMatches] = useState(0);

  useEffect(() => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      setCurrentMatch(0);
      setTotalMatches(0);
      return;
    }

    // Mock search results - in real app, this would search through PDF content
    const mockResults: SearchResult[] = [
      { page: 23, text: query, position: { x: 100, y: 200 } },
      { page: 45, text: query, position: { x: 150, y: 300 } },
      { page: 67, text: query, position: { x: 200, y: 400 } },
      // Add more mock results based on query
    ];

    const filteredResults = mockResults.filter(() => Math.random() > 0.5);
    setSearchResults(filteredResults);
    setTotalMatches(filteredResults.length);
    setCurrentMatch(filteredResults.length > 0 ? 1 : 0);
  }, [query]);

  const searchNext = () => {
    if (totalMatches > 0) {
      setCurrentMatch((prev) => (prev < totalMatches ? prev + 1 : 1));
    }
  };

  const searchPrevious = () => {
    if (totalMatches > 0) {
      setCurrentMatch((prev) => (prev > 1 ? prev - 1 : totalMatches));
    }
  };

  const clearSearch = () => {
    setSearchResults([]);
    setCurrentMatch(0);
    setTotalMatches(0);
  };

  return {
    searchResults,
    currentMatch,
    totalMatches,
    searchNext,
    searchPrevious,
    clearSearch,
  };
}
