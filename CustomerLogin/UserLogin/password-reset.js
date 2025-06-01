import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js"
import {
  getAuth,
  sendPasswordResetEmail,
  fetchSignInMethodsForEmail,
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js"
import { getFirestore, collection, query, where, limit, getDocs } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js"

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

document.addEventListener("DOMContentLoaded", () => {
  const resetForm = document.getElementById("resetForm")
  const emailInput = document.getElementById("email")
  const confirmEmailInput = document.getElementById("confirm-email")
  const submitButton = document.querySelector(".login-button")

  const emailError = document.getElementById("email-error")
  const confirmEmailError = document.getElementById("confirm-email-error")

  function showError(element, message) {
    if (element) {
      element.textContent = message
      element.style.display = "block"
    }
  }

  function clearErrors() {
    ;[emailError, confirmEmailError].forEach((error) => {
      if (error) {
        error.textContent = ""
        error.style.display = "none"
      }
    })
  }

  function showLoading(show) {
    if (!submitButton) return

    const buttonText = submitButton.querySelector(".button-text")
    const loadingText = submitButton.querySelector(".loading-text")
    const successText = submitButton.querySelector(".success-text")

    if (show) {
      submitButton.disabled = true
      submitButton.classList.add("loading")
      if (buttonText) buttonText.style.display = "none"
      if (loadingText) loadingText.style.display = "flex"
      if (successText) successText.style.display = "none"
    } else {
      submitButton.disabled = false
      submitButton.classList.remove("loading")
      if (buttonText) buttonText.style.display = "block"
      if (loadingText) loadingText.style.display = "none"
      if (successText) successText.style.display = "none"
    }
  }

  function showSuccess() {
    if (!submitButton) return

    const buttonText = submitButton.querySelector(".button-text")
    const loadingText = submitButton.querySelector(".loading-text")
    const successText = submitButton.querySelector(".success-text")

    submitButton.classList.remove("loading")
    submitButton.classList.add("success")

    if (buttonText) buttonText.style.display = "none"
    if (loadingText) loadingText.style.display = "none"
    if (successText) successText.style.display = "flex"
  }

  function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
    return emailRegex.test(email)
  }

  // Check if email exists in Firebase Auth or user collections (including subcollections and fields)
  async function checkEmailExists(email) {
    const normalizedEmail = email.toLowerCase().trim();
    console.log(`\n=== Starting email check for: ${normalizedEmail} ===`);
    let emailFound = false;
    
    try {
      // 1. Check Firebase Auth (identifier)
      console.log('\n1. 🔍 Checking Firebase Auth...');
      try {
        const methods = await fetchSignInMethodsForEmail(auth, normalizedEmail);
        if (methods && methods.length > 0) {
          console.log(`✅ Email found in Firebase Auth`);
          emailFound = true;
        } else {
          console.log('ℹ️ Email not found in Firebase Auth');
        }
      } catch (authError) {
        console.error('⚠️ Error checking Firebase Auth:', authError);
      }
      
      // If not found in Auth, check collections and their document fields
      if (!emailFound) {
        const collections = ['students', 'faculty', 'vendors'];
        
        for (let i = 0; i < collections.length && !emailFound; i++) {
          const collectionName = collections[i];
          console.log(`\n${i+2}. 🔍 Checking ${collectionName} collection...`);
          
          try {
            // Get all documents in the collection
            const collectionRef = collection(db, collectionName);
            const querySnapshot = await getDocs(collectionRef);
            
            // Check each document
            for (const doc of querySnapshot.docs) {
              const userData = doc.data();
              
              // Check if email exists in the document's account field
              if (userData.account && userData.account.email && 
                  userData.account.email.toLowerCase().trim() === normalizedEmail) {
                console.log(`✅ Email found in ${collectionName} collection (account field)`);
                emailFound = true;
                break;
              }
              
              // Check if email exists directly in the document
              if (userData.email && userData.email.toLowerCase().trim() === normalizedEmail) {
                console.log(`✅ Email found in ${collectionName} collection (direct field)`);
                emailFound = true;
                break;
              }
              
              // Check account subcollection if exists
              try {
                const accountCollectionRef = collection(doc.ref, 'account');
                const accountSnapshot = await getDocs(accountCollectionRef);
                
                for (const accountDoc of accountSnapshot.docs) {
                  const accountData = accountDoc.data();
                  
                  if (accountData.email && accountData.email.toLowerCase().trim() === normalizedEmail) {
                    console.log(`✅ Email found in ${collectionName}/${doc.id}/account subcollection`);
                    emailFound = true;
                    break;
                  }
                }
                
                if (emailFound) break;
              } catch (subError) {
                console.log(`ℹ️ No account subcollection found for ${collectionName}/${doc.id} or error:`, subError);
              }
            }
            
            if (!emailFound) {
              console.log(`ℹ️ Email not found in ${collectionName} collection or subcollections`);
            }
          } catch (error) {
            console.error(`⚠️ Error checking ${collectionName} collection:`, error);
          }
        }
      }
      
      // Final result
      if (emailFound) {
        console.log(`✅ Email found in at least one location`);
        return true;
      } else {
        console.log('❌ Email not found in any location');
        return false;
      }
      
    } catch (error) {
      console.error('Unexpected error in checkEmailExists:', error);
      // In case of unexpected errors, don't allow reset
      return false;
    }
  }

  if (resetForm) {
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault()

      clearErrors()

      const email = emailInput.value.trim()
      const confirmEmail = confirmEmailInput.value.trim()

      console.log("Form submitted with email:", email)

      // Validate email format
      if (!validateEmail(email)) {
        showError(emailError, "Please enter a valid email address.")
        return
      }

      // Check if emails match
      if (email !== confirmEmail) {
        showError(confirmEmailError, "Email addresses do not match.")
        return
      }

      // Check for common email typos (same as login)
      if (
        email.includes("@gmail.con") ||
        email.includes("@gmail.cm") ||
        email.includes("@yahoo.con") ||
        email.includes("@hotmail.con")
      ) {
        showError(emailError, "Did you mean " + email.replace(/\.(con|cm)$/, ".com") + "?")
        return
      }

      showLoading(true)

      try {
        // Check if email exists in the system
        console.log("Starting email existence check...")
        const emailExists = await checkEmailExists(email)
        console.log("Email exists check result:", emailExists)

        if (!emailExists) {
          showError(emailError, "No account found with this email address in our system.")
          showLoading(false)
          return
        }
        
        // If we get here, the email exists in one of our collections
        console.log("Email found in database, proceeding with password reset...")

        console.log("Sending password reset email...")
        await sendPasswordResetEmail(auth, email)
        console.log("Password reset email sent successfully")

        // Show success message
        showSuccess()

        // Clear form
        resetForm.reset()

        // Redirect to login page after 3 seconds
        setTimeout(() => {
          // Check if we're in the vendor section
          const isVendorPage = window.location.pathname.includes('Vendor');
          window.location.href = isVendorPage ? "VendorLogin/VendorLogin.html" : "UserLogin.html";
        }, 3000)
      } catch (error) {
        console.error("Password reset error:", error)

        // Handle specific Firebase errors
        let errorMessage = "Failed to send reset link. Please try again."

        switch (error.code) {
          case "auth/user-not-found":
            errorMessage = "No account found with this email address."
            break
          case "auth/invalid-email":
            errorMessage = "Please enter a valid email address."
            break
          case "auth/too-many-requests":
            errorMessage = "Too many requests. Please try again later."
            break
          case "auth/network-request-failed":
            errorMessage = "Network error. Please check your connection."
            break
        }

        showError(emailError, errorMessage)
        showLoading(false)
      }
    })
  }
  // Clear errors when user starts typing
  ;[emailInput, confirmEmailInput].forEach((input) => {
    if (input) {
      input.addEventListener("input", () => {
        clearErrors()
      })
    }
  })
})
