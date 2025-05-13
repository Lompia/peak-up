/**
 * LandingPage-loggedin.js
 * Handles functionality for the logged-in version of the Landing Page
 */

// Import Firebase modules
import { 
  getAuth, 
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { 
  getFirestore,
  doc, 
  getDoc 
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";
import { app } from "./firebase-config.js";

// Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const profileDropdown = document.querySelector('.profile-dropdown');
const dropdownContent = document.querySelector('.dropdown-content');
const signOutButton = document.querySelector('.signout-button');
const welcomeBanner = document.querySelector('.welcome-banner');
const userNameElement = document.querySelector('.user-name');

// Check if user is logged in
onAuthStateChanged(auth, async (user) => {
  if (user) {
    // User is signed in
    console.log('User is logged in:', user.uid);
    
    // Load user data from Firestore if available
    try {
      // First try to get student profile
      let userDoc = await getDoc(doc(db, "students", user.uid));
      
      if (!userDoc.exists()) {
        // If not a student, try faculty
        userDoc = await getDoc(doc(db, "faculty", user.uid));
      }
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        // Set profile icon if user has a custom profile picture
        if (userData.profilePicture) {
          const profileIcon = document.querySelector('.profile-icon');
          profileIcon.src = userData.profilePicture;
        }
        
        // Display welcome message if element exists
        if (welcomeBanner && userNameElement) {
          userNameElement.textContent = userData.firstName || userData.email;
          welcomeBanner.style.display = 'block';
        }
      }
    } catch (error) {
      console.error("Error getting user data:", error);
    }
  } else {
    // No user is signed in, redirect to regular landing page
    window.location.href = 'LandingPage.html';
  }
});

// Handle sign out
signOutButton.addEventListener('click', async () => {
  try {
    await signOut(auth);
    // Redirect to regular landing page after sign out
    window.location.href = 'LandingPage.html';
  } catch (error) {
    console.error("Error signing out:", error);
  }
});

// Profile dropdown interactions
// Toggle dropdown when clicking on profile icon
profileDropdown.addEventListener('click', (event) => {
  // Prevent this from immediately triggering the document click handler
  event.stopPropagation();
  
  // Toggle dropdown visibility
  if (dropdownContent.style.display === 'block') {
    dropdownContent.style.display = 'none';
  } else {
    dropdownContent.style.display = 'block';
  }
});

// Close dropdown when clicking outside
document.addEventListener('click', (event) => {
  if (!profileDropdown.contains(event.target) && dropdownContent.style.display === 'block') {
    dropdownContent.style.display = 'none';
  }
});

// Profile dropdown links
const setupProfileLinks = () => {
  const viewProfileLink = document.querySelector('.dropdown-content a:first-child');
  const myOrdersLink = document.querySelector('.dropdown-content a:nth-child(2)');
  const accountSettingsLink = document.querySelector('.dropdown-content a:nth-child(3)');
  
  if (viewProfileLink) {
    viewProfileLink.addEventListener('click', (e) => {
      e.preventDefault();
      // Check if user is student or faculty and redirect accordingly
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          try {
            const studentDoc = await getDoc(doc(db, "students", user.uid));
            if (studentDoc.exists()) {
              window.location.href = 'Student/StudentProfile/StudentProfile.html';
            } else {
              window.location.href = 'Faculty/FacultyProfile/FacultyProfile.html';
            }
          } catch (error) {
            console.error("Error checking user type:", error);
          }
        }
      });
    });
  }
  
  if (myOrdersLink) {
    myOrdersLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'OrderHistory.html';
    });
  }
  
  if (accountSettingsLink) {
    accountSettingsLink.addEventListener('click', (e) => {
      e.preventDefault();
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          try {
            const studentDoc = await getDoc(doc(db, "students", user.uid));
            if (studentDoc.exists()) {
              window.location.href = 'Student/StudentEdit/StudentEdit.html';
            } else {
              window.location.href = 'Faculty/FacultyEdit/FacultyEdit.html';
            }
          } catch (error) {
            console.error("Error checking user type:", error);
          }
        }
      });
    });
  }
};

// Set up links after DOM is fully loaded
document.addEventListener('DOMContentLoaded', setupProfileLinks);

// Handle Order Now button
const orderNowButton = document.querySelector('.primary-button');
if (orderNowButton) {
  orderNowButton.addEventListener('click', () => {
    window.location.href = 'MenuList.html';
  });
}
