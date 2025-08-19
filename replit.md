# SEC EDGAR Analyzer

### Overview

This is a financial filings research platform that allows users to search, view, and analyze SEC EDGAR documents. The application enables users to search for company filings by ticker symbol, filter by filing types (10-K, 10-Q), and view the documents in an integrated PDF viewer with advanced features like search, bookmarks, and financial data highlighting.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client is built with React 18 using TypeScript and follows a component-based architecture. Key design decisions include:

- **UI Framework**: Uses shadcn/ui components with Radix UI primitives for accessibility and consistency
- **Styling**: Tailwind CSS with CSS custom properties for theming support
- **State Management**: React Query (TanStack Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe form management

The frontend is organized into logical directories:
- `components/` - Reusable UI components and business logic components
- `pages/` - Route-level components
- `hooks/` - Custom React hooks for shared logic
- `lib/` - Utility functions and configuration

### Backend Architecture
The server uses Express.js with TypeScript in an ESM setup. Core architectural patterns include:

- **API Design**: RESTful endpoints with consistent error handling middleware
- **Data Access**: Abstract storage interface (`IStorage`) with in-memory implementation for development
- **External Integration**: SEC EDGAR API integration with proper headers and rate limiting considerations
- **Request/Response Flow**: Structured JSON responses with comprehensive logging

### Data Storage Solutions
The application uses a flexible storage abstraction:

- **Development**: In-memory storage with Map-based data structures
- **Production Ready**: Drizzle ORM configuration for PostgreSQL with proper schema definitions
- **Schema Design**: Three main entities - companies, filings, and searches with proper relationships

Database schema includes:
- Companies table with ticker, name, CIK, and industry classification
- Filings table with form type, dates, URLs, and metadata
- Searches table for query history and caching

### Component Architecture
Key frontend components follow a modular design:

- **SearchSection**: Handles company search with form validation
- **CompanyInfo**: Displays company metadata in a card layout
- **FilingsResults**: Shows search results with filtering and pagination
- **PDFViewer**: Integrated document viewer with toolbar and navigation
- **BookmarkSidebar**: Document navigation with hierarchical bookmarks

### Build and Development
The application uses Vite for fast development and building:

- **Development**: Hot module replacement with error overlay
- **Production**: Optimized builds with code splitting
- **TypeScript**: Strict type checking across client and server
- **Path Aliases**: Simplified imports with @ prefix for client code

## External Dependencies

### SEC EDGAR API
- **Company Tickers Endpoint**: `https://www.sec.gov/files/company_tickers.json`
- **EDGAR Data API**: `https://data.sec.gov` for filing submissions
- **Requirements**: User-Agent header mandatory for API access
- **Rate Limiting**: Implemented to respect SEC guidelines

### Database Services
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **Drizzle ORM**: Type-safe database queries and migrations
- **Connection Management**: Environment-based DATABASE_URL configuration

### UI and Styling
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling with custom design tokens
- **Google Fonts**: Inter font family for typography
- **shadcn/ui**: Pre-built component library with consistent theming

### Development Tools
- **Vite**: Build tool with plugin ecosystem
- **TypeScript**: Static type checking
- **ESLint/Prettier**: Code formatting and linting
- **React Query**: Server state caching and synchronization

### Runtime Dependencies
- **React 18**: Frontend framework with concurrent features
- **Express**: Node.js web framework
- **Zod**: Schema validation for type safety
- **Date-fns**: Date manipulation and formatting
- **Wouter**: Lightweight routing solution