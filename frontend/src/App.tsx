import { useState, useEffect } from 'react';
import { 
  BarChart3, Users, Banknote, Watch, AlertCircle,
  Search, Plus, X, Sun, Moon, Lock, Printer
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { login, fetchCustomers, fetchLoans, createCustomer, createLoanAndItem, settlePayment } from './api';

export default function App() {
  const [isAuthenticated, setIsAuth] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Data State
  const [customers, setCustomers] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  
  // Modal states
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [activePrintLoan, setActivePrintLoan] = useState<any>(null);
  
  // Search Filters
  const [globalSearch, setGlobalSearch] = useState('');
  
  // Forms
  const [customerForm, setCustomerForm] = useState({ firstName: '', lastName: '', idNumber: '', phone: '', address: '' });
  const [loanForm, setLoanForm] = useState({ customerId: '', jewelryType: 'Chain', description: '', karat: '22K', weight: 0, estimatedValue: 0, principalAmount: 0, dueDate: '', storageLocation: 'Vault A' });

  const loadData = async () => {
    const c = await fetchCustomers();
    const l = await fetchLoans();
    setCustomers(c);
    setLoans(l);
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleLogin = async (e: any) => {
    e.preventDefault();
    const success = await login(loginForm.email, loginForm.password);
    if (success) {
      setIsAuth(true);
      await loadData();
    } else {
      alert("Invalid credentials. Try admin@pawnshop.com / admin123");
    }
  };

  const handleAddCustomer = async (e: any) => {
    e.preventDefault();
    await createCustomer(customerForm);
    setShowCustomerModal(false);
    setCustomerForm({ firstName: '', lastName: '', idNumber: '', phone: '', address: '' });
    loadData();
  };

  const setDueDateOffset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setLoanForm({...loanForm, dueDate: d.toISOString().split('T')[0]});
  };

  const handleAddLoan = async (e: any) => {
    e.preventDefault();
    
    // Generate Serial IDs
    const prefix = loanForm.jewelryType.substring(0, 3).toUpperCase();
    const rawId = Math.floor(10000 + Math.random() * 90000);
    const finalCode = `${prefix}${rawId}`;

    const itemData = {
      jewelryType: loanForm.jewelryType,
      itemCode: finalCode,
      description: loanForm.description,
      karat: loanForm.karat,
      weight: Number(loanForm.weight),
      estimatedValue: Number(loanForm.estimatedValue),
      status: 'PAWNED',
      storageLocation: loanForm.storageLocation
    };
    const loanData = {
      customerId: loanForm.customerId,
      principalAmount: Number(loanForm.principalAmount),
      dueDate: new Date(loanForm.dueDate).toISOString(),
      status: 'ACTIVE'
    };
    await createLoanAndItem(itemData, loanData);
    setShowLoanModal(false);
    loadData();
  };

  const handleSettle = async (loanId: string, amount: number) => {
    await settlePayment(loanId, amount);
    loadData();
  };

  const executePrint = (loan: any) => {
    setActivePrintLoan(loan);
    setTimeout(() => {
      window.print();
    }, 200);
  };

  // Metrics Logic
  const activeLoans = loans.filter(l => l.status === 'ACTIVE');
  const totalPrincipal = activeLoans.reduce((sum, l) => sum + l.principalAmount, 0);
  
  const today = new Date().toISOString().split('T')[0];
  const dueToday = activeLoans.filter(l => l.dueDate.startsWith(today)).length;
  const overdueCount = activeLoans.filter(l => l.dueDate < today).length;

  // Search Logic
  const filteredCustomers = customers.filter(c => 
    (c.firstName + ' ' + c.lastName + ' ' + c.idNumber).toLowerCase().includes(globalSearch.toLowerCase())
  );
  
  const filteredLoans = loans.filter(l => 
    (l.customer?.firstName + ' ' + l.customer?.idNumber + ' ' + l.pawnItem?.description + ' ' + l.pawnItem?.itemCode).toLowerCase().includes(globalSearch.toLowerCase())
  );

  // Currency Formatter
  const formatLKR = (val: number) => 'Rs. ' + val.toLocaleString('en-LK');

  if (!isAuthenticated) {
    return (
      <div className={`h-screen flex items-center justify-center transition-colors ${isDarkMode ? 'dark bg-[#0B0F19]' : 'bg-gray-100'}`}>
        <div className="bg-white dark:bg-surface p-8 rounded-2xl shadow-2xl max-w-sm w-full border dark:border-white/10">
          <div className="flex justify-center mb-6">
            <div className="bg-primary/20 p-4 rounded-full">
              <Lock className="w-8 h-8 text-primary" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-center mb-6 text-gray-900 dark:text-white">PawnVault Admin</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Email / Username</label>
              <input required value={loginForm.email} onChange={e => setLoginForm({...loginForm, email: e.target.value})} type="text" placeholder="admin@pawnshop.com" className="w-full mt-1 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-2 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Password</label>
              <input required value={loginForm.password} onChange={e => setLoginForm({...loginForm, password: e.target.value})} type="password" placeholder="admin123" className="w-full mt-1 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-2 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <button type="submit" className="w-full bg-primary text-white dark:text-[#0B0F19] font-bold py-2 rounded-lg hover:bg-primary/90 transition-colors">
              Secure Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* -----------------------------
          PRINTABLE BILL RECEIPT LAYER
      --------------------------------- */}
      <div className="hidden print:flex flex-col items-center bg-white text-black p-8 h-screen w-full relative z-[99999]">
        {activePrintLoan && (
          <div className="max-w-md w-full border-2 border-black p-8 rounded-lg outline-2 outline-black">
            <div className="text-center mb-6 border-b-2 border-black pb-4">
              <h1 className="text-3xl font-black uppercase tracking-widest">PawnVault</h1>
              <p className="text-sm font-bold mt-1">Official Pawn Ticket Receipt</p>
              <p className="text-xs uppercase mt-2">Ticket ID: {activePrintLoan.id.substring(0,8)}</p>
            </div>
            
            <div className="flex justify-between items-start mb-6 border-b-2 border-black pb-6">
              <div className="space-y-1">
                <p className="text-xs text-gray-500 font-bold uppercase">Customer</p>
                <p className="font-bold">{activePrintLoan.customer?.firstName} {activePrintLoan.customer?.lastName}</p>
                <p className="text-xs">{activePrintLoan.customer?.idNumber}</p>
                <p className="text-xs">{activePrintLoan.customer?.phone}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 font-bold uppercase">Issue Date</p>
                <p className="font-bold">{new Date(activePrintLoan.issueDate).toLocaleDateString()}</p>
                <p className="text-xs text-gray-500 font-bold uppercase mt-2">Due Date</p>
                <p className="font-bold">{new Date(activePrintLoan.dueDate).toLocaleDateString()}</p>
              </div>
            </div>

            <div className="mb-6 space-y-2 border-b-2 border-black pb-6">
              <div className="flex justify-between">
                <span className="font-bold uppercase text-xs">Jewelry Tracking ID</span>
                <span className="font-bold font-mono">{activePrintLoan.pawnItem?.itemCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold uppercase text-xs">Assets Description</span>
                <span className="text-sm text-right w-1/2">{activePrintLoan.pawnItem?.description}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold uppercase text-xs">Purity / Weight</span>
                <span className="font-bold font-mono">{activePrintLoan.pawnItem?.karat} • {activePrintLoan.pawnItem?.weight}g</span>
              </div>
            </div>

            <div className="flex justify-between items-center mb-8 bg-gray-100 p-4 rounded text-lg">
                <span className="font-black uppercase">Principal Issued</span>
                <span className="font-black text-2xl">{formatLKR(activePrintLoan.principalAmount)}</span>
            </div>

            <div className="flex flex-col items-center justify-center space-y-4">
              <QRCodeCanvas value={`pawnvault://loan/${activePrintLoan.id}`} size={140} level="H" />
              <p className="text-xs text-center text-gray-500 font-semibold uppercase">Scan to access Live Ledger</p>
            </div>
            
            <p className="text-center text-[10px] mt-8 text-gray-400">Terms & Conditions Apply. Forfeiture occurs 14 days after Due Date.</p>
          </div>
        )}
      </div>


      {/* -----------------------------
          MAIN APPLICATION DOM
      --------------------------------- */}
      <div className="flex h-screen bg-gray-50 dark:bg-[#0B0F19] text-gray-900 dark:text-white overflow-hidden transition-colors duration-300 print:hidden">
        
        {/* Sidebar */}
        <aside className="w-64 border-r border-gray-200 dark:border-white/10 bg-white dark:bg-surface/80 flex flex-col z-20">
          <div className="p-6 border-b border-gray-200 dark:border-white/10">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              PawnVault
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">LKR Management System</p>
          </div>
          <nav className="flex-1 p-4 space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'orders', label: 'Running Orders', icon: Watch },
              { id: 'customers', label: 'Customers', icon: Users },
              { id: 'loans', label: 'Historical Ledger', icon: Banknote },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  activeTab === item.id 
                  ? 'bg-primary/10 dark:bg-primary/20 text-primary border border-primary/20 dark:border-primary/30' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden relative">
          <header className="h-20 border-b border-gray-200 dark:border-white/10 bg-white dark:bg-surface/80 flex items-center justify-between px-8 z-10 w-full transition-colors">
            <div className="relative w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                value={globalSearch}
                onChange={e => setGlobalSearch(e.target.value)}
                placeholder="Search by NIC, Customer Name, or Jewelry Block..." 
                className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all font-sans"
              />
            </div>
            <div className="flex items-center space-x-6">
              <button onClick={() => setIsDarkMode(!isDarkMode)} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button className="bg-primary hover:bg-primary/90 text-white dark:text-[#0B0F19] px-4 py-2 rounded-full font-semibold flex items-center space-x-2 transition-transform shadow-md" onClick={() => setShowLoanModal(true)}>
                <Plus className="w-4 h-4" />
                <span>New Loan</span>
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-8 relative">
            <div className="max-w-6xl mx-auto space-y-8 pb-20">
              
              {activeTab === 'dashboard' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white dark:bg-surface/80 shadow-sm border border-gray-100 dark:border-white/10 p-6 rounded-2xl">
                      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Active Book Value</p>
                      <h3 className="text-3xl font-bold mt-2 text-primary">{formatLKR(totalPrincipal)}</h3>
                    </div>
                    <div className="bg-white dark:bg-surface/80 shadow-sm border border-gray-100 dark:border-white/10 p-6 rounded-2xl">
                      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Due Today (Action)</p>
                      <h3 className={`text-3xl font-bold mt-2 ${dueToday > 0 ? 'text-accent' : 'text-gray-400'}`}>{dueToday}</h3>
                    </div>
                    <div className="bg-white dark:bg-surface/80 shadow-sm border border-gray-100 dark:border-white/10 p-6 rounded-2xl">
                      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Overdue Default Loans</p>
                      <div className="flex items-center mt-2 space-x-2">
                         <h3 className="text-3xl font-bold text-danger">{overdueCount}</h3>
                         {overdueCount > 0 && <AlertCircle className="w-5 h-5 text-danger animate-pulse"/>}
                      </div>
                    </div>
                    <div className="bg-white dark:bg-surface/80 shadow-sm border border-gray-100 dark:border-white/10 p-6 rounded-2xl flex flex-col justify-between">
                      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Bills Printed Today</p>
                      <h3 className="text-3xl font-bold text-secondary">{activeLoans.filter(l => l.issueDate?.startsWith(today)).length}</h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8 my-8">
                     <div className="bg-white dark:bg-surface/80 shadow-md border border-gray-100 dark:border-white/10 rounded-2xl p-6">
                        <h2 className="text-lg font-bold border-b border-gray-100 dark:border-white/10 pb-4 mb-4">Latest Bill Intakes</h2>
                        <div className="space-y-4">
                           {activeLoans.slice(0, 5).map(l => (
                              <div key={l.id} className="flex justify-between items-center rounded-lg p-3 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10">
                                 <div>
                                   <p className="font-bold text-primary">{l.pawnItem?.itemCode}</p>
                                   <p className="text-xs text-gray-500">{l.customer?.firstName}</p>
                                 </div>
                                 <button onClick={() => executePrint(l)} className="text-xs flex items-center space-x-1 hover:text-white bg-white/5 px-2 py-1 rounded">
                                   <Printer className="w-3 h-3" /> <span>Print</span>
                                 </button>
                               </div>
                           ))}
                           {activeLoans.length === 0 && <p className="text-gray-400 text-sm">No new bills.</p>}
                        </div>
                     </div>
                  </div>
                </>
              )}

              {activeTab === 'orders' && (
                <div className="bg-white dark:bg-surface/80 shadow-md border border-gray-100 dark:border-white/10 rounded-2xl overflow-hidden mt-8">
                  <div className="px-6 py-5 border-b border-gray-100 dark:border-white/10 bg-gray-50 dark:bg-white/[0.02]">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Active Running Orders</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-gray-50 dark:bg-white/5 text-gray-500 dark:text-gray-400">
                        <tr>
                          <th className="px-6 py-4 font-medium">Jewelry ID</th>
                          <th className="px-6 py-4 font-medium">Customer</th>
                          <th className="px-6 py-4 font-medium">Specs</th>
                          <th className="px-6 py-4 font-medium">Disbursed (LKR)</th>
                          <th className="px-6 py-4 font-medium">Due Date</th>
                          <th className="px-6 py-4 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                        {filteredLoans.filter(l => l.status === 'ACTIVE').map((row: any) => (
                          <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                            <td className="px-6 py-4 font-bold font-mono text-secondary">{row.pawnItem?.itemCode}</td>
                            <td className="px-6 py-4 font-medium">{row.customer?.firstName} {row.customer?.lastName}</td>
                            <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                              {row.pawnItem?.jewelryType} • {row.pawnItem?.karat} • {row.pawnItem?.weight}g
                            </td>
                            <td className="px-6 py-4 font-semibold text-primary">{formatLKR(row.principalAmount)}</td>
                            <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{new Date(row.dueDate).toLocaleDateString()}</td>
                            <td className="px-6 py-4 flex space-x-2">
                              <button onClick={() => executePrint(row)} className="text-xs bg-secondary/10 border border-secondary/20 text-secondary hover:bg-secondary hover:text-white transition-colors px-3 py-1 rounded-full flex items-center">
                                <Printer className="w-3 h-3 mr-1" /> Print
                              </button>
                              <button onClick={() => handleSettle(row.id, row.principalAmount)} className="text-xs bg-accent/10 border border-accent/20 text-accent hover:bg-accent hover:text-white transition-colors px-3 py-1 rounded-full">
                                Settle
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredLoans.filter(l => l.status === 'ACTIVE').length === 0 && (
                          <tr><td colSpan={6} className="text-center py-8 text-gray-400">No active running orders found.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'customers' && (
                <div className="bg-white dark:bg-surface/80 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-white/10">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">Customer Database</h2>
                    <button onClick={() => setShowCustomerModal(true)} className="bg-primary hover:bg-primary/90 text-white dark:text-[#0B0F19] px-4 py-2 rounded-full font-semibold flex items-center space-x-2 transition-transform">
                      <Plus className="w-4 h-4" />
                      <span>Add Customer</span>
                    </button>
                  </div>
                  
                  <div className="overflow-x-auto border border-gray-100 dark:border-white/10 rounded-xl">
                      <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 dark:bg-white/5 text-gray-500 dark:text-gray-400">
                          <tr>
                            <th className="px-6 py-4">Name</th>
                            <th className="px-6 py-4">Phone</th>
                            <th className="px-6 py-4">Associated Loans</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                          {filteredCustomers.map((c: any) => (
                            <tr key={c.id}>
                              <td className="px-6 py-4 font-medium">{c.firstName} {c.lastName}</td>
                              <td className="px-6 py-4">{c.phone}</td>
                              <td className="px-6 py-4">{c.loans?.length || 0} Records</td>
                            </tr>
                          ))}
                          {filteredCustomers.length === 0 && (
                            <tr><td colSpan={3} className="text-center py-8 text-gray-500">No customers registered yet.</td></tr>
                          )}
                        </tbody>
                      </table>
                  </div>
                </div>
              )}

              {activeTab === 'loans' && (
                <div className="bg-white dark:bg-surface/80 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-white/10">
                  <h2 className="text-2xl font-semibold mb-6 text-gray-800 dark:text-white">Full Historical Ledger</h2>
                  <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 dark:bg-white/5 text-gray-500 dark:text-gray-400">
                          <tr>
                            <th className="px-6 py-4 font-medium">Tracking Code</th>
                            <th className="px-6 py-4 font-medium">Customer</th>
                            <th className="px-6 py-4 font-medium">Jewelry Summary</th>
                            <th className="px-6 py-4 font-medium">Value Disbursed</th>
                            <th className="px-6 py-4 font-medium">Settle Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                          {filteredLoans.map((row: any) => (
                            <tr key={row.id}>
                              <td className="px-6 py-4 font-mono font-bold">{row.pawnItem?.itemCode}</td>
                              <td className="px-6 py-4">{row.customer?.firstName} {row.customer?.lastName}</td>
                              <td className="px-6 py-4 text-gray-500 dark:text-gray-400">{row.pawnItem?.karat} • {row.pawnItem?.weight}g Jewelry</td>
                              <td className="px-6 py-4 font-semibold">{formatLKR(row.principalAmount)}</td>
                              <td className="px-6 py-4">
                                <span className={`px-2 py-1 rounded-md text-xs font-semibold ${row.status === 'ACTIVE' ? 'bg-primary/20 text-primary' : 'bg-accent/20 text-accent'}`}>
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {filteredLoans.length === 0 && (
                            <tr><td colSpan={5} className="text-center py-8 text-gray-500">No loans found.</td></tr>
                          )}
                        </tbody>
                      </table>
                  </div>
                </div>
              )}

            </div>
          </div>
        </main>

        {showCustomerModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-gray-900/40 dark:bg-black/80 backdrop-blur-sm print:hidden">
            <div className="bg-white dark:bg-surface w-full max-w-md p-6 rounded-2xl shadow-2xl border border-gray-200 dark:border-white/20">
               {/* Modal Header */}
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Register Customer</h3>
                <button onClick={() => setShowCustomerModal(false)} className="text-gray-400 hover:text-gray-900 dark:hover:text-white"><X className="w-5 h-5"/></button>
              </div>
              <form onSubmit={handleAddCustomer} className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-gray-600 dark:text-gray-400 mb-1 block">First Name</label>
                    <input required value={customerForm.firstName} onChange={e => setCustomerForm({...customerForm, firstName: e.target.value})} type="text" className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white shadow-sm" />
                  </div>
                  <div>
                    <label className="text-gray-600 dark:text-gray-400 mb-1 block">Last Name</label>
                    <input required value={customerForm.lastName} onChange={e => setCustomerForm({...customerForm, lastName: e.target.value})} type="text" className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white shadow-sm" />
                  </div>
                </div>
                <div>
                   <label className="text-gray-600 dark:text-gray-400 mb-1 block">NIC / Identity Number</label>
                   <input required value={customerForm.idNumber} onChange={e => setCustomerForm({...customerForm, idNumber: e.target.value})} type="text" className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white shadow-sm" />
                </div>
                <div>
                   <label className="text-gray-600 dark:text-gray-400 mb-1 block">Phone Number</label>
                   <input required value={customerForm.phone} onChange={e => setCustomerForm({...customerForm, phone: e.target.value})} type="text" className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white shadow-sm" />
                </div>
                 <div>
                   <label className="text-gray-600 dark:text-gray-400 mb-1 block">Residential Address</label>
                   <textarea required value={customerForm.address} onChange={e => setCustomerForm({...customerForm, address: e.target.value})} className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white shadow-sm" rows={2}></textarea>
                </div>
                <button type="submit" className="w-full bg-primary text-white dark:text-[#0B0F19] font-bold py-3 mt-4 rounded-xl hover:bg-primary/90 transition-colors">Save Customer</button>
              </form>
            </div>
          </div>
        )}

        {showLoanModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-gray-900/40 dark:bg-black/80 backdrop-blur-sm print:hidden">
            <div className="bg-white dark:bg-surface w-full max-w-2xl p-6 rounded-2xl shadow-2xl border border-gray-200 dark:border-white/20 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Issue Jewelry Serial</h3>
                <button onClick={() => setShowLoanModal(false)} className="text-gray-400 hover:text-gray-900 dark:hover:text-white"><X className="w-5 h-5"/></button>
              </div>
              
              <form onSubmit={handleAddLoan} className="space-y-6 text-sm">
                
                <div className="p-4 border border-gray-200 dark:border-white/10 rounded-xl bg-gray-50 dark:bg-white/5">
                  <h4 className="font-semibold text-primary mb-3">1. Select Assessed Customer</h4>
                  <select required value={loanForm.customerId} onChange={e => setLoanForm({...loanForm, customerId: e.target.value})} className="w-full bg-white dark:bg-surface border border-gray-200 dark:border-white/20 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white">
                    <option value="" disabled>Select a user from database...</option>
                    {filteredCustomers.map((c) => (
                      <option key={c.id} value={c.id}>{c.firstName} {c.lastName} (NIC: {c.idNumber})</option>
                    ))}
                  </select>
                </div>

                <div className="p-4 border border-gray-200 dark:border-white/10 rounded-xl bg-gray-50 dark:bg-white/5">
                  <h4 className="font-semibold text-primary mb-3">2. Jewelry Item Analytics</h4>
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div>
                      <label className="text-gray-600 dark:text-gray-400 mb-1 block">Category</label>
                      <select required value={loanForm.jewelryType} onChange={e => setLoanForm({...loanForm, jewelryType: e.target.value})} className="w-full bg-white dark:bg-surface border border-gray-200 dark:border-white/20 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white">
                         <option>Chain</option>
                         <option>Pendant</option>
                         <option>Ring</option>
                         <option>Bracelet</option>
                         <option>Necklace</option>
                         <option>Bangle</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-gray-600 dark:text-gray-400 mb-1 block">Gold Karat</label>
                      <select required value={loanForm.karat} onChange={e => setLoanForm({...loanForm, karat: e.target.value})} className="w-full bg-white dark:bg-surface border border-gray-200 dark:border-white/20 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white">
                         <option>18K</option><option>20K</option><option>22K</option><option>24K</option>
                      </select>
                    </div>
                     <div>
                      <label className="text-gray-600 dark:text-gray-400 mb-1 block">Grams</label>
                      <input required type="number" step="0.01" min="0" value={loanForm.weight || ''} onChange={e => setLoanForm({...loanForm, weight: Number(e.target.value)})} className="w-full bg-white dark:bg-surface border border-gray-200 dark:border-white/20 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white" />
                    </div>
                    <div>
                      <label className="text-gray-600 dark:text-gray-400 mb-1 block">Valuation</label>
                      <input required type="number" min="0" value={loanForm.estimatedValue || ''} onChange={e => setLoanForm({...loanForm, estimatedValue: Number(e.target.value)})} className="w-full bg-white dark:bg-surface border border-gray-200 dark:border-white/20 rounded-lg p-2 focus:border-primary focus:outline-none dark:text-white" />
                    </div>
                  </div>
                  <div>
                     <label className="text-gray-600 dark:text-gray-400 mb-1 block">Visual Description</label>
                     <textarea required value={loanForm.description} onChange={e => setLoanForm({...loanForm, description: e.target.value})} className="w-full bg-white dark:bg-surface border border-gray-200 dark:border-white/20 rounded-lg p-2 flex-grow focus:border-primary focus:outline-none dark:text-white" rows={2}></textarea>
                  </div>
                </div>

                <div className="p-4 border border-gray-200 dark:border-white/10 rounded-xl bg-gray-50 dark:bg-white/5">
                  <h4 className="font-semibold text-primary mb-3">3. Disbursed Loan Terms</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-gray-600 dark:text-gray-400 mb-1 block">LKR Issued</label>
                      <input required max={loanForm.estimatedValue || 9999999} type="number" value={loanForm.principalAmount || ''} onChange={e => setLoanForm({...loanForm, principalAmount: Number(e.target.value)})} className="w-full bg-white dark:bg-white/10 border border-danger/30 rounded-lg p-2 focus:border-primary focus:outline-none text-xl font-bold dark:text-white" />
                    </div>
                     <div>
                      <label className="text-gray-600 dark:text-gray-400 mb-1 block">Expected Due Date</label>
                      <input required type="date" value={loanForm.dueDate} onChange={e => setLoanForm({...loanForm, dueDate: e.target.value})} className="w-full bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 rounded-lg p-2 focus:border-primary focus:outline-none text-lg dark:text-white" />
                      
                      <div className="flex space-x-2 mt-2">
                         <button type="button" onClick={() => setDueDateOffset(7)} className="flex-1 bg-gray-200 dark:bg-white/10 py-1 rounded text-xs font-semibold hover:bg-gray-300 dark:hover:bg-white/20 transition-colors">1 Wk</button>
                         <button type="button" onClick={() => setDueDateOffset(30)} className="flex-1 bg-gray-200 dark:bg-white/10 py-1 rounded text-xs font-semibold hover:bg-gray-300 dark:hover:bg-white/20 transition-colors">1 Mth</button>
                         <button type="button" onClick={() => setDueDateOffset(365)} className="flex-1 bg-gray-200 dark:bg-white/10 py-1 rounded text-xs font-semibold hover:bg-gray-300 dark:hover:bg-white/20 transition-colors">1 Yr</button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                   <button disabled={customers.length === 0} type="submit" className="bg-primary hover:bg-primary/90 disabled:opacity-50 text-white dark:text-[#0B0F19] px-8 py-3 rounded-xl font-bold text-lg shadow-md transition-transform hover:scale-105 active:scale-95">
                     Create Ticket
                   </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
