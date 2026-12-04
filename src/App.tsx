import { Toaster as AppToaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useDataStore } from "@/stores/dataStore";
import { useEffect, useRef, startTransition, lazy, Suspense } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ApiLoader, ConcentricRingsLoader } from "@/components/ApiLoader";
import Login from "@/pages/Login";
import { PerformanceMonitor } from "@/utils/performanceMonitor";
import { applyThemeColor } from "@/lib/themeColors";
import { PwaInstallDialog } from "@/components/pwa/PwaInstallDialog";
import { PwaUpdatePrompt } from "@/components/pwa/PwaUpdatePrompt";

// Lazy load pages for faster navigation
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Customers = lazy(() => import("@/pages/Customers"));
const CustomerForm = lazy(() => import("@/pages/CustomerForm"));
const Invoices = lazy(() => import("@/pages/Invoices"));
const InvoiceForm = lazy(() => import("@/pages/InvoiceForm"));
const InvoiceView = lazy(() => import("@/pages/InvoiceView"));
const InvoicePrint = lazy(() => import("@/pages/InvoicePrint"));
const Expenses = lazy(() => import("@/pages/Expenses"));
const Products = lazy(() => import("@/pages/Products"));
const Reports = lazy(() => import("@/pages/Reports"));
const Settings = lazy(() => import("@/pages/SettingsNew"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const WebManagement = lazy(() => import("@/pages/WebManagement"));
const WebBusinessSettings = lazy(() => import("@/pages/WebBusinessSettings"));
const AuditLogs = lazy(() => import("@/pages/AuditLogs"));

const queryClient = new QueryClient();

function AppContent() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const isAuthInitialized = useAuthStore(s => s.isInitialized);
  const restoreSession = useAuthStore(s => s.restoreSession);
  const user = useAuthStore(s => s.user);
  const theme = useSettingsStore(s => s.theme);
  const themeColor = useSettingsStore(s => s.themeColor);
  const fetchSettings = useSettingsStore(s => s.fetchSettings);
  const isLoaded = useSettingsStore(s => s.isLoaded);
  const fetchData = useDataStore(s => s.fetchData);
  const dataFetched = useDataStore(s => s.dataFetched);
  const hasFetchedRef = useRef(false);
  const hasSettingsFetchedRef = useRef(false);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  // Fetch settings when authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoaded && !hasSettingsFetchedRef.current) {
      hasSettingsFetchedRef.current = true;
      console.log('User authenticated, fetching settings...');

      startTransition(() => {
        fetchSettings().catch(err => {
          console.error('Failed to fetch settings after login:', err);
          hasSettingsFetchedRef.current = false;
        });
      });
    }
  }, [isAuthenticated, isLoaded, fetchSettings]);

  // Fetch data when authenticated
  useEffect(() => {
    if (isAuthenticated && !dataFetched && !hasFetchedRef.current) {
        hasFetchedRef.current = true;
        // Use startTransition to avoid blocking UI updates
        startTransition(() => {
          fetchData();
        });
    }
  }, [isAuthenticated, dataFetched, fetchData]);

  // Apply theme (dark/light mode)
  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  // Apply theme color
  useEffect(() => {
    applyThemeColor(themeColor, theme);
  }, [themeColor, theme]);

  if (!isAuthInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <ConcentricRingsLoader text="Loading..." />
      </div>
    );
  }

  if (!isAuthenticated) return <Login />;

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-white/20 dark:bg-slate-950/20"><ConcentricRingsLoader text="Loading..." /></div>}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/new" element={<CustomerForm />} />
          <Route path="/customers/edit/:id" element={<CustomerForm />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/invoices/new" element={<InvoiceForm />} />
          <Route path="/invoices/edit/:id" element={<InvoiceForm />} />
          <Route path="/invoice/:id" element={<InvoiceView />} />
          <Route path="/products" element={<Products />} />
          <Route path="/expenses" element={<Expenses />} />
          {user?.role === 'admin' && (
            <>
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/audit-logs" element={<AuditLogs />} />
              <Route path="/web/:resource" element={<WebManagement />} />
              <Route path="/web-settings/:section" element={<WebBusinessSettings />} />
            </>
          )}
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/invoice/print/:id" element={<InvoicePrint />} />
      </Routes>
    </Suspense>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ApiLoader />
      <AppToaster />
      <BrowserRouter>
        <AppContent />
        <PwaInstallDialog />
        <PwaUpdatePrompt />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
