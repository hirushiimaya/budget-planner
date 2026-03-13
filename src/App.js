import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';

const EXPENSE_CATS = ["Food/Groceries", "Clothing", "Bills/Utilities", "Transport", "Rent/Lease", "Leisure", "Other"];
const INCOME_CATS = ["Salary", "Freelance", "Business", "Fixed Deposit", "Gift"];
const COLORS = ['#00b894', '#d63031', '#0984e3', '#fdcb6e', '#6c5ce7', '#a29bfe', '#fab1a0'];

function App() {
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('sl_finance_pro_v5');
    return saved ? JSON.parse(saved) : [];
  });

  const [mode, setMode] = useState('expense'); 
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food/Groceries');
  const [editingId, setEditingId] = useState(null);
  const [historyTab, setHistoryTab] = useState('all');
  const [budgetGoal, setBudgetGoal] = useState(() => localStorage.getItem('sl_budget_goal') || 50000);

  useEffect(() => {
    localStorage.setItem('sl_finance_pro_v5', JSON.stringify(transactions));
    localStorage.setItem('sl_budget_goal', budgetGoal);
  }, [transactions, budgetGoal]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!amount) return;

    if (editingId) {
      // FIXED UPDATE LOGIC: We map through and only update the specific ID
      const updated = transactions.map(t => {
        if (t.id === editingId) {
          return { 
            ...t, 
            title: t.type === 'income' ? `Deposit: ${category}` : title, 
            amount: parseFloat(amount), 
            category: category 
            // Note: We DO NOT change t.type here to prevent mixing income/expenses
          };
        }
        return t;
      });
      setTransactions(updated);
      setEditingId(null);
    } else {
      const newEntry = {
        id: Date.now(),
        title: mode === 'income' ? `Deposit: ${category}` : title,
        amount: parseFloat(amount),
        category,
        type: mode,
        date: new Date().toLocaleDateString('en-GB')
      };
      setTransactions([newEntry, ...transactions]);
    }
    resetForm();
  };

  const resetForm = () => {
    setAmount('');
    setTitle('');
    setEditingId(null);
    setCategory(mode === 'income' ? 'Salary' : 'Food/Groceries');
  };

  const startEdit = (t) => {
    setEditingId(t.id);
    setMode(t.type); // This forces the form to match the transaction type
    setAmount(t.amount);
    setCategory(t.category);
    setTitle(t.type === 'expense' ? t.title : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteItem = (id) => {
    if(window.confirm("Are you sure?")) {
      setTransactions(transactions.filter(t => t.id !== id));
      if(editingId === id) setEditingId(null);
    }
  };

  const clearAllData = () => {
    if (window.confirm("⚠️ This will wipe everything. Proceed?")) {
      setTransactions([]);
      setEditingId(null);
    }
  };

  const exportToCSV = () => {
    if (transactions.length === 0) return alert("No data!");
    const headers = "Date,Description,Category,Type,Amount(Rs.)\n";
    const rows = transactions.map(t => `${t.date},${t.title},${t.category},${t.type},${t.amount}`).join("\n");
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `SL_Finance_2026.csv`);
    link.click();
  };

  const formatRs = (val) => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(val).replace('LKR', 'Rs.');
  const totalInc = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = totalInc - totalExp;
  const budgetUsage = Math.min((totalExp / budgetGoal) * 100, 100);

  const filteredTransactions = transactions.filter(t => historyTab === 'all' ? true : t.type === historyTab);
  const chartData = EXPENSE_CATS.map(cat => ({
    name: cat,
    value: transactions.filter(t => t.category === cat && t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  })).filter(v => v.value > 0);

  return (
    <div className="container">
      <div className="header-card">
        <h1 className="app-title">Finance Pro SL 🇱🇰</h1>
        <div className="stats-grid">
          <div className="stat-card income-box"><small>Income</small><h3>+{formatRs(totalInc)}</h3></div>
          <div className="stat-card expense-box"><small>Expenses</small><h3>-{formatRs(totalExp)}</h3></div>
          <div className="stat-card balance-box"><small>Balance</small><h2 className={balance >= 0 ? 'text-pos' : 'text-neg'}>{formatRs(balance)}</h2></div>
        </div>
        <div className="budget-section">
          <div className="budget-info"><span>Budget: <strong>{formatRs(budgetGoal)}</strong></span><span>{budgetUsage.toFixed(0)}% Used</span></div>
          <div className="progress-bar-bg"><motion.div className="progress-fill" animate={{ width: `${budgetUsage}%` }} style={{ backgroundColor: budgetUsage > 90 ? '#ff7675' : '#00b894' }} /></div>
          <input type="range" min="10000" max="1000000" step="5000" value={budgetGoal} onChange={(e) => setBudgetGoal(e.target.value)} className="budget-slider" />
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <div className="mode-tabs">
            {/* Tabs are disabled during Edit to prevent changing type by mistake */}
            <button disabled={editingId} className={mode === 'expense' ? 'tab active-exp' : 'tab'} onClick={() => {setMode('expense'); setCategory('Food/Groceries');}}>Expense</button>
            <button disabled={editingId} className={mode === 'income' ? 'tab active-inc' : 'tab'} onClick={() => {setMode('income'); setCategory('Salary');}}>Income</button>
          </div>
          <form onSubmit={handleSave} className="dynamic-form">
            <h3>{editingId ? `Editing ${mode}` : `New ${mode}`}</h3>
            {mode === 'expense' && <input type="text" placeholder="Description..." value={title} onChange={e => setTitle(e.target.value)} required />}
            <input type="number" placeholder="Amount (Rs.)" value={amount} onChange={e => setAmount(e.target.value)} required />
            <select value={category} onChange={e => setCategory(e.target.value)}>
              {(mode === 'income' ? INCOME_CATS : EXPENSE_CATS).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="form-btns">
               <button type="submit" className={mode === 'income' ? 'btn-inc-submit' : 'btn-exp-submit'}>{editingId ? 'Update' : 'Save'}</button>
               {editingId && <button type="button" className="btn-cancel" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
        </div>

        <div className="card chart-card">
          <h3>Expense Pie</h3>
          <div className="chart-box">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={chartData} innerRadius={50} outerRadius={70} dataKey="value" paddingAngle={5}>{chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart>
              </ResponsiveContainer>
            ) : <p className="empty-txt">No expenses</p>}
          </div>
        </div>
      </div>

      <div className="card history-card">
        <div className="history-header">
          <div className="history-tabs">
            {['all', 'income', 'expense'].map(t => (
              <button key={t} className={historyTab === t ? 'h-tab h-active' : 'h-tab'} onClick={() => setHistoryTab(t)}>{t.toUpperCase()}</button>
            ))}
          </div>
          <div className="util-btns">
            <button className="export-btn" onClick={exportToCSV}>Export CSV</button>
            <button className="reset-btn" onClick={clearAllData}>Reset All</button>
          </div>
        </div>
        <ul className="trans-list">
          <AnimatePresence>
            {filteredTransactions.map(t => (
              <motion.li key={t.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={t.type}>
                <div className="dot"></div>
                <div className="details"><strong>{t.title}</strong><span>{t.category} • {t.date}</span></div>
                <div className="list-right">
                  <span className="amount">{formatRs(t.amount)}</span>
                  <div className="action-btns">
                    <button className="edit-btn" onClick={() => startEdit(t)}>✎</button>
                    <button className="del-btn" onClick={() => deleteItem(t.id)}>×</button>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}
export default App;
