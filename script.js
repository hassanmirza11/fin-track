// --- Supabase Config ---
const SUPABASE_URL ='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzZHpqcGZicWh3cHd1dHRqanJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NzYxMDAsImV4cCI6MjExMTQ1MjEwMH0.vBriCdgWVtiAMX4cK4txegbJ4ff3TJufLaSckGqJzI4';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- DOM Elements: Dashboard ---
const form = document.getElementById('transaction-form');
const titleInput = document.getElementById('title');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const budgetInput = document.getElementById('monthly-budget');

const balanceEl = document.getElementById('balance');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');
const budgetPercentEl = document.getElementById('budget-percent');
const budgetProgressEl = document.getElementById('budget-progress');
const txCountEl = document.getElementById('tx-count');

const listEl = document.getElementById('transaction-list');
const emptyMsg = document.getElementById('empty-msg');
const filterCategory = document.getElementById('filter-category');
const clearAllBtn = document.getElementById('clear-all');

// --- DOM Elements: Auth, Sign Up, Forgot Password & Profile ---
const authModal = document.getElementById('auth-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const authTabs = document.getElementById('auth-tabs');
const tabLogin = document.getElementById('tab-login');
const tabSignup = document.getElementById('tab-signup');

const authTitle = document.getElementById('auth-title');
const authSubtitle = document.getElementById('auth-subtitle');
const demoPassHint = document.getElementById('demo-pass-hint');

const guestActions = document.getElementById('guest-actions');
const userActions = document.getElementById('user-actions');
const helloGreeting = document.getElementById('hello-greeting');
const openLoginBtn = document.getElementById('open-login-btn');
const openSignupBtn = document.getElementById('open-signup-btn');
const openProfileBtn = document.getElementById('open-profile-btn');
const logoutBtn = document.getElementById('logout-btn');
const sessionText = document.getElementById('session-text');
const stripAuthBtn = document.getElementById('strip-auth-btn');

const loginForm = document.getElementById('login-form');
const loginEmailInput = document.getElementById('login-email');
const loginPasswordInput = document.getElementById('login-password');
const loginError = document.getElementById('login-error');

const signupForm = document.getElementById('signup-form');
const signupNameInput = document.getElementById('signup-name');
const signupEmailInput = document.getElementById('signup-email');
const signupPasswordInput = document.getElementById('signup-password');
const signupError = document.getElementById('signup-error');

const openForgotBtn = document.getElementById('open-forgot-btn');
const backToLoginBtn = document.getElementById('back-to-login-btn');
const forgotForm = document.getElementById('forgot-form');
const forgotStep1 = document.getElementById('forgot-step-1');
const forgotStep2 = document.getElementById('forgot-step-2');
const forgotEmailInput = document.getElementById('forgot-email');
const verifyEmailBtn = document.getElementById('verify-email-btn');
const forgotError = document.getElementById('forgot-error');
const newPasswordInput = document.getElementById('new-password');
const confirmPasswordInput = document.getElementById('confirm-password');
const resetError = document.getElementById('reset-error');

const profileModal = document.getElementById('profile-modal');
const closeProfileBtn = document.getElementById('close-profile-btn');
const profileForm = document.getElementById('profile-form');
const profileNameInput = document.getElementById('profile-name');
const profileEmailInput = document.getElementById('profile-email');
const profileError = document.getElementById('profile-error');

const categoryIcons = {
  Food: '🍔',
  Travel: '🚇',
  Bills: '⚡',
  Shopping: '🛍️',
  Salary: '💼',
  Other: '📦'
};

dateInput.valueAsDate = new Date();

let currentUser = null; // { name, email }
let transactions = [];
let monthlyBudget = 20000;

function getOwnerKey() {
  return currentUser ? currentUser.email.toLowerCase() : 'guest';
}

function getGuestKeys() {
  return {
    txKey: 'fintrack_guest_tx',
    budgetKey: 'fintrack_guest_budget'
  };
}

function updateAuthUI() {
  demoPassHint.textContent = 'create or use a Supabase user';
  if (currentUser) {
    guestActions.classList.add('hidden');
    userActions.classList.remove('hidden');
    helloGreeting.textContent = `Hello, ${currentUser.name}`;
    sessionText.innerHTML = `Hello, <strong>${currentUser.name}</strong> (${currentUser.email}) — Cloud-synced via Supabase.`;
    stripAuthBtn.classList.add('hidden');
  } else {
    guestActions.classList.remove('hidden');
    userActions.classList.add('hidden');
    sessionText.innerHTML = `Using <strong>Guest Space</strong> (local browser) — Sign in or sign up to sync to Supabase.`;
    stripAuthBtn.classList.remove('hidden');
  }
}

async function loadFinanceData() {
  const owner = getOwnerKey();

  if (owner === 'guest') {
    const { txKey, budgetKey } = getGuestKeys();
    transactions = JSON.parse(localStorage.getItem(txKey)) || [];
    monthlyBudget = parseFloat(localStorage.getItem(budgetKey)) || 20000;
    budgetInput.value = monthlyBudget;
    renderTransactions();
    return;
  }

  const { data: txData, error: txError } = await supabaseClient
    .from('transactions')
    .select('*')
    .eq('user_email', owner)
    .order('id', { ascending: false });

  if (!txError) {
    transactions = (txData || []).map(row => ({ ...row, amount: Number(row.amount) }));
  }

  const { data: budgetRow } = await supabaseClient
    .from('budgets')
    .select('monthly_budget')
    .eq('user_email', owner)
    .maybeSingle();

  monthlyBudget = budgetRow ? Number(budgetRow.monthly_budget) : 20000;
  budgetInput.value = monthlyBudget;
  renderTransactions();
}

async function saveBudget() {
  const owner = getOwnerKey();
  if (owner === 'guest') {
    localStorage.setItem(getGuestKeys().budgetKey, monthlyBudget.toString());
    return;
  }

  await supabaseClient
    .from('budgets')
    .upsert([{ user_email: owner, monthly_budget: monthlyBudget }], { onConflict: 'user_email' });
}

// --- Modal Controls ---
function openAuthModal(mode = 'login') {
  authModal.classList.remove('hidden');
  loginError.classList.add('hidden');
  signupError.classList.add('hidden');
  forgotError.classList.add('hidden');
  resetError.classList.add('hidden');
  if (mode === 'signup') showSignupView();
  else if (mode === 'forgot') showForgotView();
  else showLoginView();
}

function closeAuthModal() {
  authModal.classList.add('hidden');
  loginForm.reset();
  signupForm.reset();
  forgotForm.reset();
}

function showLoginView() {
  authTabs.classList.remove('hidden');
  tabLogin.classList.add('active');
  tabSignup.classList.remove('active');
  authTitle.textContent = 'Sign In';
  authSubtitle.textContent = 'Access your personal budget and transactions.';
  loginForm.classList.remove('hidden');
  signupForm.classList.add('hidden');
  forgotForm.classList.add('hidden');
}

function showSignupView() {
  authTabs.classList.remove('hidden');
  tabSignup.classList.add('active');
  tabLogin.classList.remove('active');
  authTitle.textContent = 'Create Account';
  authSubtitle.textContent = 'Sign up to save your budget in the cloud.';
  signupForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
  forgotForm.classList.add('hidden');
}

function showForgotView() {
  authTabs.classList.add('hidden');
  authTitle.textContent = 'Forgot Password';
  authSubtitle.textContent = 'Enter your email to receive a Supabase password reset link.';
  loginForm.classList.add('hidden');
  signupForm.classList.add('hidden');
  forgotForm.classList.remove('hidden');
  forgotStep1.classList.remove('hidden');
  forgotStep2.classList.add('hidden');
}

tabLogin.addEventListener('click', showLoginView);
tabSignup.addEventListener('click', showSignupView);
openLoginBtn.addEventListener('click', () => openAuthModal('login'));
openSignupBtn.addEventListener('click', () => openAuthModal('signup'));
stripAuthBtn.addEventListener('click', () => openAuthModal('login'));
closeModalBtn.addEventListener('click', closeAuthModal);
openForgotBtn.addEventListener('click', showForgotView);
backToLoginBtn.addEventListener('click', showLoginView);
authModal.addEventListener('click', (e) => {
  if (e.target === authModal) closeAuthModal();
});

// --- Edit Profile Modal (Updates Name in Supabase Auth Metadata) ---
function openProfileModal() {
  if (!currentUser) return;
  profileNameInput.value = currentUser.name;
  profileEmailInput.value = currentUser.email;
  profileEmailInput.disabled = true;
  profileError.classList.add('hidden');
  profileModal.classList.remove('hidden');
}

function closeProfileModal() {
  profileModal.classList.add('hidden');
  profileForm.reset();
}

openProfileBtn.addEventListener('click', openProfileModal);
closeProfileBtn.addEventListener('click', closeProfileModal);
profileModal.addEventListener('click', (e) => {
  if (e.target === profileModal) closeProfileModal();
});

profileForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  const updatedName = profileNameInput.value.trim();
  if (!updatedName) {
    profileError.textContent = 'Full name cannot be empty.';
    profileError.classList.remove('hidden');
    return;
  }

  const { error } = await supabaseClient.auth.updateUser({
    data: { full_name: updatedName }
  });

  if (error) {
    profileError.textContent = error.message;
    profileError.classList.remove('hidden');
    return;
  }

  currentUser.name = updatedName;
  closeProfileModal();
  updateAuthUI();
});

// --- Sign Up ---
signupForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  signupError.classList.add('hidden');

  const name = signupNameInput.value.trim();
  const email = signupEmailInput.value.trim().toLowerCase();
  const password = signupPasswordInput.value;

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } }
  });

  if (error) {
    signupError.textContent = error.message;
    signupError.classList.remove('hidden');
    return;
  }

  if (data.session && data.user) {
    currentUser = {
      name: data.user.user_metadata?.full_name || name,
      email: data.user.email
    };
    closeAuthModal();
    updateAuthUI();
    await loadFinanceData();
  } else {
    alert('Account created! Check your email to confirm, then sign in.');
    showLoginView();
  }
});

// --- Sign In ---
loginForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  loginError.classList.add('hidden');

  const email = loginEmailInput.value.trim().toLowerCase();
  const password = loginPasswordInput.value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

  if (error) {
    loginError.textContent = error.message;
    loginError.classList.remove('hidden');
    return;
  }

  if (data.user) {
    currentUser = {
      name: data.user.user_metadata?.full_name || data.user.email.split('@')[0],
      email: data.user.email
    };
  }

  closeAuthModal();
  updateAuthUI();
  await loadFinanceData();
});

// --- Forgot Password (Sends Reset Email) ---
verifyEmailBtn.addEventListener('click', async function () {
  forgotError.classList.add('hidden');
  const email = forgotEmailInput.value.trim().toLowerCase();
  if (!email) {
    forgotError.textContent = 'Please enter your registered email.';
    forgotError.classList.remove('hidden');
    return;
  }

  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.href
  });

  if (error) {
    forgotError.textContent = error.message;
    forgotError.classList.remove('hidden');
    return;
  }

  alert('Password reset link sent to your email.');
  showLoginView();
});

logoutBtn.addEventListener('click', async function () {
  await supabaseClient.auth.signOut();
  currentUser = null;
  updateAuthUI();
  await loadFinanceData();
});

// --- Finance & UI Logic ---
function formatCurrency(num) {
  return '₹' + Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function updateSummary() {
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  balanceEl.textContent = (balance < 0 ? '-' : '') + formatCurrency(balance);
  incomeEl.textContent = '+' + formatCurrency(income);
  expenseEl.textContent = '-' + formatCurrency(expense);

  const usedPercent = monthlyBudget > 0 ? Math.min(Math.round((expense / monthlyBudget) * 100), 100) : 0;
  budgetPercentEl.textContent = `${usedPercent}%`;
  budgetProgressEl.style.width = `${usedPercent}%`;
  budgetProgressEl.style.background = usedPercent >= 90 ? '#ef4444' : usedPercent >= 70 ? '#f59e0b' : '#38bdf8';
}

function renderTransactions() {
  const selectedCategory = filterCategory.value;
  listEl.innerHTML = '';

  const filtered = selectedCategory === 'All'
    ? transactions
    : transactions.filter(t => t.category === selectedCategory);

  txCountEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'transaction' : 'transactions'}`;
  emptyMsg.style.display = filtered.length === 0 ? 'block' : 'none';

  filtered.forEach(t => {
    const li = document.createElement('li');
    li.classList.add('transaction-item', t.type);
    const sign = t.type === 'income' ? '+' : '-';
    const icon = categoryIcons[t.category] || '📦';

    li.innerHTML = `
      <div class="item-left">
        <div class="cat-badge">${icon}</div>
        <div class="item-info">
          <h4>${t.title}</h4>
          <small>${t.category} • ${t.date}</small>
        </div>
      </div>
      <div class="item-right">
        <span class="amount-text">${sign}${formatCurrency(t.amount)}</span>
        <button class="delete-btn" onclick="deleteTransaction(${t.id})" title="Delete">✕</button>
      </div>
    `;
    listEl.appendChild(li);
  });

  updateSummary();
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  const selectedType = document.querySelector('input[name="tx-type"]:checked').value;
  const owner = getOwnerKey();

  const newTx = {
    id: Date.now(),
    user_email: owner,
    title: titleInput.value.trim(),
    amount: parseFloat(amountInput.value),
    type: selectedType,
    category: categoryInput.value,
    date: dateInput.value
  };

  if (owner === 'guest') {
    transactions.unshift(newTx);
    localStorage.setItem(getGuestKeys().txKey, JSON.stringify(transactions));
    renderTransactions();
  } else {
    const { error } = await supabaseClient.from('transactions').insert([newTx]);
    if (error) {
      alert('Save failed: ' + error.message);
      return;
    }
    await loadFinanceData();
  }

  titleInput.value = '';
  amountInput.value = '';
});

budgetInput.addEventListener('input', async function () {
  const val = parseFloat(budgetInput.value);
  monthlyBudget = val > 0 ? val : 0;
  await saveBudget();
  updateSummary();
});

async function deleteTransaction(id) {
  const owner = getOwnerKey();
  if (owner === 'guest') {
    transactions = transactions.filter(t => t.id !== id);
    localStorage.setItem(getGuestKeys().txKey, JSON.stringify(transactions));
    renderTransactions();
  } else {
    const { error } = await supabaseClient.from('transactions').delete().eq('id', id);
    if (error) {
      alert('Delete failed: ' + error.message);
      return;
    }
    await loadFinanceData();
  }
}

filterCategory.addEventListener('change', renderTransactions);

clearAllBtn.addEventListener('click', async () => {
  if (transactions.length === 0) return;
  if (!confirm('Clear all saved transactions?')) return;

  const owner = getOwnerKey();
  if (owner === 'guest') {
    transactions = [];
    localStorage.setItem(getGuestKeys().txKey, JSON.stringify(transactions));
    renderTransactions();
  } else {
    await supabaseClient.from('transactions').delete().eq('user_email', owner);
    await loadFinanceData();
  }
});

// Init session
(async function init() {
  const { data } = await supabaseClient.auth.getSession();
  if (data.session?.user) {
    currentUser = {
      name: data.session.user.user_metadata?.full_name || data.session.user.email.split('@')[0],
      email: data.session.user.email
    };
  }
  updateAuthUI();
  await loadFinanceData();
})();
