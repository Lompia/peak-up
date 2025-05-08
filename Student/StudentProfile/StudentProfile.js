import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged, 
  signOut 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  getDoc 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function formatDate(dateString) {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return dateString; 
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const elements = {
    fullName: document.getElementById('fullName'),
    familyName: document.getElementById('familyName'),
    givenName: document.getElementById('givenName'),
    middleInitial: document.getElementById('middleInitial'),
    age: document.getElementById('age'),
    birthDate: document.getElementById('birthDate'),
    sex: document.getElementById('sex'),
    schoolId: document.getElementById('schoolId'),
    college: document.getElementById('college'),
    program: document.getElementById('program'),
    yearLevel: document.getElementById('yearLevel'),
    email: document.getElementById('email'),
    passwordField: document.getElementById('passwordField'),
    togglePasswordBtn: document.getElementById('togglePasswordBtn'),
    toggleIcon: document.getElementById('toggleIcon'),
    signOutButton: document.getElementById('signOutButton')
  };

  let actualPassword = "********";

  elements.togglePasswordBtn.addEventListener('click', function() {
    if (elements.passwordField.textContent === '********') {

      elements.passwordField.textContent = actualPassword;
      elements.toggleIcon.classList.remove('fa-eye-slash');
      elements.toggleIcon.classList.add('fa-eye');
    } else {

      elements.passwordField.textContent = "********";
      elements.toggleIcon.classList.remove('fa-eye');
      elements.toggleIcon.classList.add('fa-eye-slash');
    }
  });

  elements.signOutButton.addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      await signOut(auth);
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
    } catch (error) {
      console.error("Sign out error:", error);
      alert("Error signing out. Please try again.");
    }
  });

  // Auth state change handler
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
      return;
    }

    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (!userDoc.exists()) {
        throw new Error("No student data found");
      }

      const userData = userDoc.data();
      
      elements.fullName.textContent = `${userData.personal?.givenName || ''} ${userData.personal?.familyName || ''}`.trim();
      elements.familyName.textContent = userData.personal?.familyName || "-";
      elements.givenName.textContent = userData.personal?.givenName || "-";
      elements.middleInitial.textContent = userData.personal?.middleInitial || "-";
      elements.age.textContent = userData.personal?.age || "-";
      elements.birthDate.textContent = formatDate(userData.personal?.birthDate);
      elements.sex.textContent = userData.personal?.sex || "-";
      elements.schoolId.textContent = userData.school?.id || "-";
      elements.college.textContent = userData.school?.college || "-";
      elements.program.textContent = userData.school?.program || "-";
      elements.yearLevel.textContent = userData.school?.yearLevel || "-";
      elements.email.textContent = user.email || "-";
      
      actualPassword = userData.account?.password || "********";

    } catch (error) {
      console.error("Error loading profile:", error);
      alert("Failed to load profile data");
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
    }
  });
});