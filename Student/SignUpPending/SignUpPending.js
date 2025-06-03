import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getAuth, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

function getUidFromSession() {
  return sessionStorage.getItem('signup_uid');
}

async function createAuthAccount(email, passwordHash) {
  const password = atob(passwordHash);
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    return true;
  } catch (error) {
    // If the account already exists, treat as success
    if (error.code === 'auth/email-already-in-use') {
      return true;
    }
    // Otherwise, show error and block
    document.getElementById('status-text').textContent = 'Error creating account: ' + error.message;
    return false;
  }
}

async function pollStatus(uid) {
  // Try both students and faculty collections
  let docRef = doc(db, 'students', uid);
  let docSnap = await getDoc(docRef);
  let userType = 'student';
  if (!docSnap.exists()) {
    docRef = doc(db, 'faculty', uid);
    docSnap = await getDoc(docRef);
    userType = 'faculty';
  }
  if (!docSnap.exists()) {
    document.getElementById('status-text').textContent = 'not found';
    return;
  }
  const data = docSnap.data();
  document.getElementById('status-text').textContent = data.status;
  if (data.status === 'confirmed') {
    document.getElementById('status-text').textContent = 'confirmed! Creating account...';
    // Create Auth account
    const email = data.account?.email || data.email;
    const passwordHash = data.account?.passwordHash || data.passwordHash;
    if (email && passwordHash) {
      const created = await createAuthAccount(email, passwordHash);
      if (created) {
        document.getElementById('status-text').textContent = 'Account created! Redirecting...';
        setTimeout(() => {
          if (userType === 'student') {
            window.location.href = '../StudentProfile/StudentProfile.html';
          } else {
            window.location.href = '../FacultyProfile/FacultyProfile.html';
          }
        }, 1200);
      }
    } else {
      document.getElementById('status-text').textContent = 'Missing email or password.';
    }
  } else {
    setTimeout(() => pollStatus(uid), 3000);
  }
}

async function findUidByEmail(email) {
  // Search students
  let q = query(collection(db, 'students'), where('account.email', '==', email));
  let snap = await getDocs(q);
  if (!snap.empty) {
    return snap.docs[0].id;
  }
  // Search faculty
  q = query(collection(db, 'faculty'), where('account.email', '==', email));
  snap = await getDocs(q);
  if (!snap.empty) {
    return snap.docs[0].id;
  }
  return null;
}

function showEmailLookup() {
  const container = document.querySelector('.pending-container');
  container.innerHTML += `
    <div id="email-lookup">
      <p>Can't find your signup session? Enter your email to resume:</p>
      <input type="email" id="lookup-email" placeholder="Enter your email" style="padding:0.5rem; font-size:1rem; border-radius:6px; border:1px solid #ccc;" />
      <button id="lookup-btn" style="margin-left:0.5rem; padding:0.5rem 1.2rem; border-radius:6px; background:#396c03; color:#fff; border:none; font-weight:600; cursor:pointer;">Find</button>
      <div id="lookup-error" style="color:#c0392b; margin-top:0.5rem;"></div>
    </div>
  `;
  document.getElementById('lookup-btn').onclick = async () => {
    const email = document.getElementById('lookup-email').value.trim();
    const errorDiv = document.getElementById('lookup-error');
    errorDiv.textContent = '';
    if (!email) {
      errorDiv.textContent = 'Please enter your email.';
      return;
    }
    document.getElementById('lookup-btn').disabled = true;
    document.getElementById('lookup-btn').textContent = 'Searching...';
    const uid = await findUidByEmail(email);
    if (uid) {
      sessionStorage.setItem('signup_uid', uid);
      document.getElementById('email-lookup').remove();
      pollStatus(uid);
    } else {
      errorDiv.textContent = 'No account found for this email.';
      document.getElementById('lookup-btn').disabled = false;
      document.getElementById('lookup-btn').textContent = 'Find';
    }
  };
}

const uid = getUidFromSession();
if (uid) {
  pollStatus(uid);
} else {
  document.getElementById('status-text').textContent = 'No signup session found.';
  showEmailLookup();
}

// Contact modal functionality
const modal = document.getElementById('contact-modal');
const contactBtn = document.getElementById('contact-admins-btn');
const closeBtn = document.querySelector('.close-modal');
const contactForm = document.getElementById('contact-form');

// Open modal
contactBtn.addEventListener('click', () => {
  modal.style.display = 'block';
});

// Close modal
closeBtn.addEventListener('click', () => {
  modal.style.display = 'none';
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
  if (e.target === modal) {
    modal.style.display = 'none';
  }
});

// Handle form submission
contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const subject = document.getElementById('contact-subject').value;
  const message = document.getElementById('contact-message').value;
  
  // Create mailto link with form data
  const mailtoLink = `mailto:admin@ustp.edu.ph?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  
  // Open email client
  window.location.href = mailtoLink;
  
  // Close modal
  modal.style.display = 'none';
}); 