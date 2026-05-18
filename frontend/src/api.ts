export const API_URL = '/api';

let authToken = '';

export async function login(email?: string, password?: string) {
  if (authToken) return true;
  const reqEmail = email || 'admin@pawnshop.com';
  const reqPass = password || 'admin123';
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: reqEmail, password: reqPass })
  });
  const data = await res.json();
  if (data.token) {
    authToken = data.token;
    return true;
  }
  return false;
}

export async function fetchCustomers() {
  const res = await fetch(`${API_URL}/customers`, {
    headers: { 'Authorization': `Bearer ${authToken}` }
  });
  return res.ok ? res.json() : [];
}

export async function createCustomer(data: any) {
  const res = await fetch(`${API_URL}/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function fetchLoans() {
  const res = await fetch(`${API_URL}/loans`, {
    headers: { 'Authorization': `Bearer ${authToken}` }
  });
  return res.ok ? res.json() : [];
}

export async function createLoanAndItem(itemData: any, loanData: any) {
  const itemRes = await fetch(`${API_URL}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
    body: JSON.stringify(itemData)
  });
  const item = await itemRes.json();
  if (!item.id) {
     alert("Failed to submit item to database: " + JSON.stringify(item));
     return;
  }
  
  loanData.itemId = item.id;
  
  const loanRes = await fetch(`${API_URL}/loans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
    body: JSON.stringify(loanData)
  });
  const loan = await loanRes.json();
  return { item, loan };
}

export async function settlePayment(loanId: string, amount: number) {
  const res = await fetch(`${API_URL}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
    body: JSON.stringify({
      loanId,
      amount,
      paymentType: 'SETTLEMENT'
    })
  });
  return res.json();
}
