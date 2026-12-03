import { useDataStore } from '@/stores/dataStore';
import { useAuthStore } from '@/stores/authStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { t } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { IndianRupee, TrendingUp, FileText, Users, ShoppingCart } from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useState, useMemo, useEffect } from 'react';
import { api } from '@/services/api';
import { ExternalLink } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { toast } from '../components/ui/sonner';
import { PageTitle } from '@/components/shared/PageTitle';

type StoreStatus = { closed: boolean; reason: string };

const customerGrowthChartConfig = {
  customers: {
    label: 'Customers',
    color: 'hsl(var(--primary))',
  },
  invoices: {
    label: 'Invoices',
    theme: {
      light: 'hsl(345 65% 34%)',
      dark: 'hsl(345 55% 65%)',
    },
  },
} satisfies ChartConfig;

const revenueExpenseChartConfig = {
  revenue: {
    label: 'Income',
    theme: {
      light: 'hsl(142 55% 34%)',
      dark: 'hsl(142 52% 62%)',
    },
  },
  expenses: {
    label: 'Expense',
    theme: {
      light: 'hsl(0 72% 48%)',
      dark: 'hsl(0 72% 66%)',
    },
  },
} satisfies ChartConfig;

export default function Dashboard() {
  const { invoices, customers, expenses, isLoading, dataFetched, fetchData } = useDataStore();
  const { language } = useSettingsStore();
  const user = useAuthStore((state) => state.user);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [storeStatus, setStoreStatus] = useState<StoreStatus | null>(null);
  const [savingStoreStatus, setSavingStoreStatus] = useState(false);

  // Ensure data is loaded
  useEffect(() => {
    if (!dataFetched && !isLoading) {
      console.log('[Dashboard] Data not fetched, fetching now...');
      fetchData();
    }
  }, [dataFetched, isLoading, fetchData]);

  useEffect(() => {
    api.get('/web-settings/status')
      .then((response) => setStoreStatus(response?.data ?? null))
      .catch(() => setStoreStatus(null));
  }, []);

  const toggleStoreStatus = async (closed: boolean) => {
    if (!storeStatus || savingStoreStatus) return;
    const previousStatus = storeStatus;
    setStoreStatus({ ...storeStatus, closed });
    setSavingStoreStatus(true);
    try {
      const response = await api.patch('/web-settings/status', { ...storeStatus, closed });
      setStoreStatus(response?.data ?? { ...storeStatus, closed });
      toast.success(closed ? 'Store closed' : 'Store opened');
    } catch (error: any) {
      setStoreStatus(previousStatus);
      toast.error(error.message || 'Failed to update store status');
    } finally {
      setSavingStoreStatus(false);
    }
  };

  // API may return createdAt (camelCase) or created_at (snake_case)
  const getCreatedDate = (obj: { created_at?: string; createdAt?: string; date?: string }) =>
    new Date((obj as any).created_at || (obj as any).createdAt || obj.date || '');

  // Get available years from invoices and customers
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    invoices.forEach(inv => {
      const date = getCreatedDate(inv);
      if (!isNaN(date.getTime())) years.add(date.getFullYear());
    });
    customers.forEach(cust => {
      const date = getCreatedDate(cust);
      if (!isNaN(date.getTime())) years.add(date.getFullYear());
    });
    const yearArray = Array.from(years).sort((a, b) => b - a);
    return yearArray.length > 0 ? yearArray : [new Date().getFullYear()];
  }, [invoices, customers]);

  // Calculate stats
  const stats = useMemo(() => {
    const yearStart = startOfYear(new Date(parseInt(selectedYear), 0, 1));
    const yearEnd = endOfYear(new Date(parseInt(selectedYear), 11, 31));

    const yearInvoices = invoices.filter(inv => {
      const date = getCreatedDate(inv);
      return !isNaN(date.getTime()) && date >= yearStart && date <= yearEnd;
    });

    const today = format(new Date(), 'yyyy-MM-dd');
    const yearExpenses = expenses.filter(exp => {
      const date = getCreatedDate(exp);
      return !isNaN(date.getTime()) && date >= yearStart && date <= yearEnd;
    });
    const todayExpenses = expenses.filter(exp => {
      const d = exp.date || (exp as any).created_at || (exp as any).createdAt || '';
      return format(new Date(d), 'yyyy-MM-dd') === today;
    });
    const todayExpenseTotal = todayExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);

    const totalRevenue = yearInvoices.reduce((s, i) => s + Number((i as any).totalAmount ?? i.grandTotal ?? 0), 0);
    const totalExpenses = yearExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);

    return {
      totalRevenue,
      totalInvoices: yearInvoices.length,
      totalCustomers: customers.length,
      totalExpenses,
      todayExpense: todayExpenseTotal,
    };
  }, [invoices, customers, expenses, selectedYear]);

  // Customer and invoice counts by month; getCreatedDate supports API createdAt/created_at variants.
  const customerGrowthData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = months.map((month) => ({ month, customers: 0, invoices: 0 }));
    const year = parseInt(selectedYear);

    customers.forEach(cust => {
      const date = getCreatedDate(cust);
      if (!isNaN(date.getTime()) && date.getFullYear() === year) {
        monthlyData[date.getMonth()].customers += 1;
      }
    });

    invoices.forEach((invoice) => {
      const date = getCreatedDate(invoice);
      if (!isNaN(date.getTime()) && date.getFullYear() === year) {
        monthlyData[date.getMonth()].invoices += 1;
      }
    });

    return monthlyData;
  }, [customers, invoices, selectedYear]);

  // Revenue vs expenses by month for the selected year.
  const revenueExpenseData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = months.map((month) => ({ month, revenue: 0, expenses: 0 }));
    const year = parseInt(selectedYear);

    invoices.forEach((invoice) => {
      const date = getCreatedDate(invoice);
      if (date.getFullYear() === year && !isNaN(date.getTime())) {
        monthlyData[date.getMonth()].revenue += Number((invoice as any).totalAmount ?? invoice.grandTotal ?? 0);
      }
    });

    expenses.forEach((expense) => {
      const date = getCreatedDate(expense);
      if (date.getFullYear() === year && !isNaN(date.getTime())) {
        monthlyData[date.getMonth()].expenses += Number(expense.amount || 0);
      }
    });

    return monthlyData;
  }, [invoices, expenses, selectedYear]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <PageTitle>
          {t('dashboard', language)}
        </PageTitle>
        <Select value={selectedYear} onValueChange={setSelectedYear}>
          <SelectTrigger className="w-[180px] rounded-[5px] border border-border">
            <SelectValue placeholder="Select Year" />
          </SelectTrigger>
          <SelectContent>
            {availableYears.map(year => (
              <SelectItem key={year} value={year.toString()}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {storeStatus && <section className={storeStatus.closed ? 'overflow-hidden rounded-[5px] border border-red-200 bg-red-50 shadow-sm dark:border-red-900/50 dark:bg-red-950/20' : 'rounded-[5px] border border-emerald-200 bg-emerald-50 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/20'}>
        <div className="flex flex-wrap items-center justify-between gap-5 p-5">
          <div className="flex items-center gap-4">
            {storeStatus.closed && <img src="/closed.png" alt="Store closed" className="h-20 w-24 object-contain" />}
            <div><p className={storeStatus.closed ? 'text-xl font-bold text-red-700 dark:text-red-300' : 'text-xl font-bold text-emerald-700 dark:text-emerald-300'}>{storeStatus.closed ? 'Store is currently closed' : 'Store is open'}</p><p className={storeStatus.closed ? 'mt-1 text-sm text-red-800/80 dark:text-red-200/80' : 'mt-1 text-sm text-emerald-800/80 dark:text-emerald-200/80'}>{storeStatus.closed ? (storeStatus.reason || 'The store is temporarily closed.') : 'The store is accepting customers.'}</p></div>
          </div>
          {user?.role === 'admin' && <div className="flex items-center gap-4"><label className="text-sm font-medium">{storeStatus.closed ? 'Closed' : 'Open'}</label><Switch checked={storeStatus.closed} onCheckedChange={(closed) => void toggleStoreStatus(closed)} disabled={savingStoreStatus} aria-label="Toggle store open or closed" /><a href="/web-settings/store-status" className="inline-flex items-center justify-center gap-2 rounded-[5px] border border-current/20 px-4 py-2 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"><span className="hidden sm:inline">Settings</span><ExternalLink className="h-4 w-4" /></a></div>}
        </div>
      </section>}

      {/* 5 Stats Cards - 5px radius, modern */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card border-green-600/70 bg-cyan-50/50 p-5 transition-shadow hover:shadow-lg dark:border-cyan-800 dark:bg-cyan-950/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Total Revenue</p>
              <p className="text-xl font-bold mt-1 text-green-600">₹{(Number(stats.totalRevenue) || 0).toLocaleString('en-IN')}</p>
            </div>
            <div className="w-12 h-12 rounded-[5px] bg-green-500/10 flex items-center justify-center">
              <IndianRupee className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        <div className="glass-card border-cyan-600/70 bg-emerald-50/50 p-5 transition-shadow hover:shadow-lg dark:border-emerald-800 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Total Customers</p>
              <p className="text-xl font-bold mt-1 text-cyan-600 dark:text-cyan-300">{stats.totalCustomers}</p>
            </div>
            <div className="w-12 h-12 rounded-[5px] bg-cyan-500/10 dark:bg-cyan-400/10 flex items-center justify-center">
              <Users className="w-6 h-6 text-cyan-600 dark:text-cyan-300" />
            </div>
          </div>
        </div>
        <div className="glass-card border-violet-300/70 bg-violet-50/50 p-5 transition-shadow hover:shadow-lg dark:border-violet-800 dark:bg-violet-950/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Total Invoices</p>
              <p className="text-xl font-bold mt-1 text-violet-600 dark:text-violet-300">{stats.totalInvoices}</p>
            </div>
            <div className="w-12 h-12 rounded-[5px] bg-violet-500/10 dark:bg-violet-400/10 flex items-center justify-center">
              <FileText className="w-6 h-6 text-violet-600 dark:text-violet-300" />
            </div>
          </div>
        </div>
        <div className="glass-card border-sky-600/70 bg-sky-50/50 p-5 transition-shadow hover:shadow-lg dark:border-sky-300 dark:bg-sky-950/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Total Expenses</p>
              <p className="text-xl font-bold mt-1 text-sky-600 dark:text-sky-300">₹{(Number(stats.totalExpenses) || 0).toLocaleString('en-IN')}</p>
            </div>
            <div className="w-12 h-12 rounded-[5px] bg-sky-500/10 dark:bg-sky-400/10 flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-sky-600 dark:text-sky-300" />
            </div>
          </div>
        </div>
        <div className="glass-card border-primary/30 bg-primary/5 p-5 transition-shadow hover:shadow-lg dark:border-primary/40 dark:bg-primary/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Today&apos;s Expense</p>
              <p className="text-xl font-bold mt-1 text-primary">₹{(Number(stats.todayExpense) || 0).toLocaleString('en-IN')}</p>
            </div>
            <div className="w-12 h-12 rounded-[5px] bg-primary/10 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts - 5px radius, modern */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="overflow-hidden border-border/70 bg-card shadow-sm">
          <CardHeader className="flex-row items-start justify-between space-y-0 p-6 pb-3">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold tracking-tight">
                  Customer &amp; Invoice Growth ({selectedYear})
                </CardTitle>
                <p className="text-sm text-muted-foreground">New customers and invoices each month</p>
              </div>
            </div>
            <span className="rounded-full border border-primary/15 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary">
              Monthly
            </span>
          </CardHeader>
          <CardContent className="px-4 pb-5 pt-2 sm:px-6">
            <ChartContainer config={customerGrowthChartConfig} className="h-[280px] w-full aspect-auto">
              <LineChart
                data={customerGrowthData}
                accessibilityLayer
                margin={{ top: 12, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="hsl(var(--border))"
                  strokeDasharray="3 4"
                  strokeOpacity={0.75}
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={10}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={6}
                  width={44}
                  domain={[0, 'auto']}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  tickFormatter={(value: number) =>
                    new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
                  }
                />
                <ChartTooltip
                  labelFormatter={(label) => `${label} ${selectedYear}`}
                  cursor={{ stroke: 'hsl(var(--border))', strokeDasharray: '4 4' }}
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      formatter={(value, name) => (
                        <div className="flex w-full min-w-40 items-center justify-between gap-4">
                          <span className="flex items-center gap-2 text-muted-foreground">
                            <span
                              className="h-0.5 w-3 rounded-full"
                              style={{
                                backgroundColor: name === 'Customers' ? 'var(--color-customers)' : 'var(--color-invoices)',
                              }}
                            />
                            {name}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            {`${Number(value).toLocaleString()} ${name === 'Customers' ? 'customer' : 'invoice'}${Number(value) === 1 ? '' : 's'}`}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent className="gap-5 pt-3" />} />
                <Line
                  type="monotone"
                  dataKey="customers"
                  name="Customers"
                  stroke="var(--color-customers)"
                  strokeWidth={2.75}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 3, stroke: 'hsl(var(--card))' }}
                />
                <Line
                  type="monotone"
                  dataKey="invoices"
                  name="Invoices"
                  stroke="var(--color-invoices)"
                  strokeWidth={2.75}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 3, stroke: 'hsl(var(--card))' }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-border/70 bg-card shadow-sm">
          <CardHeader className="flex-row items-start justify-between space-y-0 p-6 pb-3">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold tracking-tight">
                  Revenue vs Expenses ({selectedYear})
                </CardTitle>
                <p className="text-sm text-muted-foreground">Monthly income and spending</p>
              </div>
            </div>
            <span className="rounded-full border border-primary/15 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary">
              Monthly
            </span>
          </CardHeader>
          <CardContent className="px-4 pb-5 pt-2 sm:px-6">
            <ChartContainer config={revenueExpenseChartConfig} className="h-[280px] w-full aspect-auto">
              <LineChart
                data={revenueExpenseData}
                accessibilityLayer
                margin={{ top: 12, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="hsl(var(--border))"
                  strokeDasharray="3 4"
                  strokeOpacity={0.75}
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={10}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickMargin={6}
                  width={52}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  tickFormatter={(value: number) =>
                    new Intl.NumberFormat('en-IN', {
                      style: 'currency',
                      currency: 'INR',
                      notation: 'compact',
                      maximumFractionDigits: 1,
                    }).format(value)
                  }
                />
                <ChartTooltip
                  labelFormatter={(label) => `${label} ${selectedYear}`}
                  cursor={{ stroke: 'hsl(var(--border))', strokeDasharray: '4 4' }}
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      formatter={(value, name) => (
                        <div className="flex w-full min-w-40 items-center justify-between gap-4">
                          <span className="flex items-center gap-2 text-muted-foreground">
                            <span
                              className="h-0.5 w-3 rounded-full"
                              style={{
                                backgroundColor: name === 'Income' ? 'var(--color-revenue)' : 'var(--color-expenses)',
                              }}
                            />
                            {name}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            {new Intl.NumberFormat('en-IN', {
                              style: 'currency',
                              currency: 'INR',
                              maximumFractionDigits: 0,
                            }).format(Number(value))}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent className="gap-5 pt-3" />} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Income"
                  stroke="var(--color-revenue)"
                  strokeWidth={2.75}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 3, stroke: 'hsl(var(--card))' }}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  name="Expense"
                  stroke="var(--color-expenses)"
                  strokeWidth={2.75}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 3, stroke: 'hsl(var(--card))' }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
