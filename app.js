// ==================== ELITE SCHOLAR NEXUS - APEX ENGINE ====================

// Generate or retrieve persistent User ID
function getUserId() {
  let uid = localStorage.getItem('nexus_user_id');
  if (!uid) {
    uid = 'nexus_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('nexus_user_id', uid);
  }
  return uid;
}

const USER_ID = getUserId();
let allScholarships = [];
let userProgress = {}; 
let activePaymentId = null;

const TESTIMONIALS = [
  { name: "Brian Mutua", award: "University of York (£10k)", text: "BrightPath Scholarships made my dream come true. The 100% guarantee is real. I'm starting my Masters this September!", img: "https://ui-avatars.com/api/?name=Brian+Mutua&background=0D8ABC&color=fff" },
  { name: "Sarah Wambui", award: "Italian MAECI Scholar", text: "I was skeptical about the processing fee but it was worth every cent. The agents at BrightPath handled everything for me.", img: "https://ui-avatars.com/api/?name=Sarah+Wambui&background=cba135&color=fff" },
  { name: "Kevin Omondi", award: "Chinese Gov Scholarship", text: "Fast, reliable and professional. Don't waste time on official links that don't work. Use BrightPath Scholarships.", img: "https://ui-avatars.com/api/?name=Kevin+Omondi&background=2b8c6e&color=fff" }
];

const TICKER_MESSAGES = [
  '<span class="ticker-badge">LIVE</span> <span>Brian M. secure placement at York University!</span>',
  '<span class="ticker-badge" style="background: #1fce52">VERIFIED</span> <span>Sarah W. approved for Italian MAECI program!</span>',
  '<span class="ticker-badge">NEW</span> <span>BrightPath has assisted 15,000+ students with global funding.</span>',
  '<span class="ticker-badge" style="background: #2196f3">JOINED</span> <span>12,482 students currently in processing with BrightPath.</span>',
  '<span class="ticker-badge" style="background: #f44336">URGENT</span> <span>Chevening Kenya priority window closing in 4 days!</span>'
];

// XSS Mitigation
function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// Toast Notifications
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas fa-info-circle"></i> <span>${escapeHTML(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// Data Fetching
async function fetchScholarships() {
  try {
    const response = await fetch('http://localhost:3000/api/scholarships', { headers: { 'X-User-Id': USER_ID } });
    allScholarships = await response.json();
    renderAll();
  } catch (error) {
    console.error(error);
    showToast("Server Connection Lost. Check Node.js status.", "error");
  }
}

function loadProgress() {
  const stored = localStorage.getItem("nexus_progress");
  if(stored) userProgress = JSON.parse(stored);
}

function setStage(id, newStage) {
  if(!userProgress[id]) userProgress[id] = {};
  userProgress[id].stage = newStage;
  localStorage.setItem("nexus_progress", JSON.stringify(userProgress));
  renderAll();
}

// Modal Handlers
function openApplicationForm(id) {
  activePaymentId = id;
  nextStep(1); // Reset to first step
  document.getElementById('appFormModalOverlay').classList.add('active');
}

function nextStep(step) {
  if (step === 3) {
    // Populate summary fields
    document.getElementById('summaryCourse').innerText = document.getElementById('appCourse').value || "Selected Major";
    document.getElementById('summaryGrade').innerText = document.getElementById('appGrade').value || "---";
    
    // Simulate AI verification delay
    showToast("Analyzing academic profile...", "info");
    const btn = document.querySelector('#step2 .btn-apply:last-child');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';
    btn.disabled = true;

    setTimeout(() => {
      btn.innerHTML = originalText;
      btn.disabled = false;
      showStep(step);
      showToast("Verification Complete: APPROVED", "success");
    }, 1500);
  } else {
    showStep(step);
  }
}

function showStep(step) {
  // Hide all steps
  document.getElementById('step1').style.display = 'none';
  document.getElementById('step2').style.display = 'none';
  document.getElementById('step3').style.display = 'none';
  
  // Show target step
  document.getElementById('step' + step).style.display = 'block';
  
  // Update progress bar
  const steps = document.querySelectorAll('.progress-step');
  steps.forEach((s, idx) => {
    if(idx < step) s.classList.add('active');
    else s.classList.remove('active');
  });
}

function openPaymentModal() {
  document.getElementById('mpesaModalOverlay').classList.add('active');
}

function renderAll() {
  const grid = document.getElementById("scholarshipsGrid");
  const filtered = allScholarships; // Simplified for this view

  grid.innerHTML = filtered.map(sch => `
      <div class="card reveal">
      <div class="card-top">
        <span class="country-pill">${escapeHTML(sch.country)}</span>
        <span class="success-badge"><i class="fas fa-certificate"></i> PRIORITY PLACEMENT</span>
      </div>
      <div class="amount-tag">${escapeHTML(sch.amount)}</div>
      <div class="sch-name">${escapeHTML(sch.name)}</div>
      <div class="sch-badges">
        <span class="sch-badge"><i class="fas fa-graduation-cap"></i> ${escapeHTML(sch.level)}</span>
        <span class="sch-badge"><i class="fas fa-calendar-alt"></i> ${escapeHTML(sch.deadline)}</span>
      </div>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 20px;">${escapeHTML(sch.fit)}</p>
      <div class="sch-footer">
        <button onclick="openApplicationForm(${sch.id})" class="btn-apply">Start Application <i class="fas fa-arrow-right"></i></button>
        <span style="font-size: 0.7rem; color: var(--secondary); font-weight: 800;">OFFICIAL PARTNER</span>
      </div>
    </div>
  `).join("");

  // Populate Testimonials
  const testGrid = document.getElementById("testimonialsGrid");
  testGrid.innerHTML = TESTIMONIALS.map(t => `
    <div class="card reveal" style="padding: 30px;">
      <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px;">
        <img src="${t.img}" style="width: 50px; height: 50px; border-radius: 50%; border: 2px solid var(--secondary);">
        <div>
          <div style="font-weight: 800;">${t.name}</div>
          <div style="font-size: 0.7rem; color: var(--secondary);">${t.award}</div>
        </div>
      </div>
      <p style="font-style: italic; font-size: 0.9rem;">"${t.text}"</p>
    </div>
  `).join("");

  handleScrollReveal();
}

function handleScrollReveal() {
  const reveals = document.querySelectorAll('.reveal');
  const windowHeight = window.innerHeight;
  reveals.forEach(el => {
    const elementTop = el.getBoundingClientRect().top;
    if (elementTop < windowHeight - 100) el.classList.add('active');
  });
}

function startTicker() {
  const ticker = document.getElementById('liveTicker');
  let i = 0;
  setInterval(() => {
    ticker.style.opacity = '0';
    setTimeout(() => {
      ticker.innerHTML = TICKER_MESSAGES[i];
      ticker.style.opacity = '1';
      i = (i + 1) % TICKER_MESSAGES.length;
    }, 500);
  }, 4000);
}

function attachEvents() {
  window.addEventListener('scroll', handleScrollReveal);
  
  document.getElementById("scholarshipAppForm").addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById('appFormModalOverlay').classList.remove('active');
    openPaymentModal();
  });

  document.getElementById("triggerPaymentBtn").addEventListener("click", async () => {
    const phone = document.getElementById("mpesaPhone").value;
    if(!phone) return showToast("Enter M-Pesa Phone", "error");
    
    document.getElementById('paymentForm').style.display = 'none';
    document.getElementById('loadingState').style.display = 'block';

    setTimeout(() => {
      document.getElementById('loadingState').style.display = 'none';
      document.getElementById('successState').style.display = 'block';
    }, 4000);
  });

  document.getElementById("closeSuccessBtn").addEventListener("click", () => {
    document.getElementById('mpesaModalOverlay').classList.remove('active');
    setStage(activePaymentId, 'submitted');
    showToast("CERTIFIED SUCCESS! Application finalized.", "success");
  });

  document.getElementById("cancelModalBtn").addEventListener("click", () => {
    document.getElementById('mpesaModalOverlay').classList.remove('active');
  });
}

// --- INITIALIZE ---
loadProgress();
attachEvents();
startTicker();
fetchScholarships();
setInterval(fetchScholarships, 10000);
window.nextStep = nextStep;
