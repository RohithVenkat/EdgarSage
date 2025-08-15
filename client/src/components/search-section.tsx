import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const searchSchema = z.object({
  ticker: z.string().min(1, "Ticker is required").max(10, "Ticker too long"),
  include10K: z.boolean().default(true),
  include10Q: z.boolean().default(true),
});

type SearchForm = z.infer<typeof searchSchema>;

interface SearchSectionProps {
  onSearchResults: (results: any) => void;
}

export function SearchSection({ onSearchResults }: SearchSectionProps) {
  const { toast } = useToast();
  
  const form = useForm<SearchForm>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      ticker: "",
      include10K: true,
      include10Q: true,
    },
  });

  const searchMutation = useMutation({
    mutationFn: async (data: SearchForm) => {
      const res = await apiRequest("POST", "/api/search", data);
      return res.json();
    },
    onSuccess: (data) => {
      onSearchResults(data);
      toast({
        title: "Search completed",
        description: `Found ${data.filings.length} filings for ${data.company.ticker}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Search failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SearchForm) => {
    searchMutation.mutate(data);
  };

  return (
    <div className="p-6 border-b border-gray-200 bg-gray-50" data-testid="search-section">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Company Search</h2>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-search">
          <FormField
            control={form.control}
            name="ticker"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="block text-sm font-medium text-gray-700 mb-2">
                  Company Ticker Symbol
                </FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      {...field}
                      placeholder="e.g., AAPL, TSLA, MSFT"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-lg font-medium uppercase tracking-wide pr-12"
                      onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      data-testid="input-ticker"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={searchMutation.isPending}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2"
                      data-testid="button-search"
                    >
                      <Search className="w-4 h-4" />
                    </Button>
                  </div>
                </FormControl>
                <p className="mt-2 text-xs text-gray-500">Enter a valid US stock ticker symbol</p>
              </FormItem>
            )}
          />
          
          <div className="flex items-center space-x-4">
            <FormField
              control={form.control}
              name="include10K"
              render={({ field }) => (
                <FormItem className="flex items-center space-x-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="checkbox-10k"
                    />
                  </FormControl>
                  <FormLabel className="text-sm text-gray-700">10-K Annual Reports</FormLabel>
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="include10Q"
              render={({ field }) => (
                <FormItem className="flex items-center space-x-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="checkbox-10q"
                    />
                  </FormControl>
                  <FormLabel className="text-sm text-gray-700">10-Q Quarterly Reports</FormLabel>
                </FormItem>
              )}
            />
          </div>
        </form>
      </Form>
    </div>
  );
}
