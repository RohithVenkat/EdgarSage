import { Building } from "lucide-react";

interface CompanyInfoProps {
  company: {
    name: string;
    ticker: string;
    sector?: string;
    industry?: string;
  };
}

export function CompanyInfo({ company }: CompanyInfoProps) {
  return (
    <div className="p-6 border-b border-gray-200 bg-blue-50" data-testid="company-info">
      <div className="flex items-center space-x-3">
        <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
          <Building className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900" data-testid="text-company-name">
            {company.name}
          </h3>
          <p className="text-sm text-gray-600" data-testid="text-company-ticker">
            {company.ticker}
          </p>
          {company.sector && (
            <p className="text-xs text-gray-500" data-testid="text-company-sector">
              {company.sector}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
