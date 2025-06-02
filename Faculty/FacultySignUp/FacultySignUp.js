import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, fetchSignInMethodsForEmail } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { 
  getFirestore, 
  collection,
  query,
  where,
  getDocs,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

window.togglePasswordVisibility = (inputId, toggleButton) => {
  const input = document.getElementById(inputId)
  const icon = toggleButton.querySelector("i")
  
  if (input && icon) {
    if (input.type === "password") {
      input.type = "text"
      icon.classList.replace("fa-eye-slash", "fa-eye")
    } else {
      input.type = "password"
      icon.classList.replace("fa-eye", "fa-eye-slash")
    }
  }
}

// Helper functions
function initializePasswordFields() {
  const passwordFields = [
    { id: "password", icon: document.querySelector("#password ~ .password-toggle i") },
    { id: "confirm-password", icon: document.querySelector("#confirm-password ~ .password-toggle i") },
  ]

  passwordFields.forEach((field) => {
    const input = document.getElementById(field.id)
    if (input) {
      input.type = "password"
      input.style.webkitAppearance = "textfield"
      input.style.mozAppearance = "textfield"
      input.style.appearance = "textfield"
    }
    if (field.icon) field.icon.className = "fas fa-eye-slash"
  })
}

function showError(input, message) {
  if (!input) return
  
  clearError(input)
  
  // Create error element with icon - matching Student Sign Up style
  const errorElement = document.createElement("div")
  errorElement.className = "error-message show"
  errorElement.innerHTML = `
    <i class="fas fa-exclamation-circle"></i>
    <span>${message}</span>
  `
  
  // Force error messages to display correctly
  errorElement.style.display = "flex"
  
  if (input.id === "email") {
    const container = document.getElementById("email-error")
    if (container) {
      container.innerHTML = ""
      container.appendChild(errorElement)
      container.style.display = "block"
    }
  } else if (input.id === "password") {
    const container = document.getElementById("password-strength")
    if (container) {
      // Save any non-error content
      const strengthText = container.querySelector(".strength-text")
      container.innerHTML = ""
      container.appendChild(errorElement)
      // Ensure the error is visible
      container.style.display = "block"
    }
  } else if (input.id === "confirm-password") {
    const container = document.getElementById("password-match-error")
    if (container) {
      container.innerHTML = ""
      container.appendChild(errorElement)
      container.style.display = "block"
    }
  } else if (input.id === "birthDate" || input.id === "facultyId") {
    let errorContainer = input.parentElement?.querySelector(".error-container")
    if (!errorContainer) {
      errorContainer = document.createElement("div")
      errorContainer.className = "error-container"
      input.parentElement?.appendChild(errorContainer)
    }
    errorContainer.appendChild(errorElement)
  }

  if (["birthDate", "facultyId", "email", "password", "confirm-password"].includes(input.id)) {
    input.classList.add("error")
  }
}

function clearError(input) {
  if (!input) return
  
  if (["birthDate", "facultyId", "email", "password", "confirm-password"].includes(input.id)) {
    input.classList.remove("error")
  }
  
  const clearContainer = (containerId) => {
    const container = document.getElementById(containerId)
    if (container) container.innerHTML = ""
  }

  if (input.id === "email") {
    clearContainer("email-error")
  } else if (input.id === "password") {
    clearContainer("password-strength")
  } else if (input.id === "confirm-password") {
    clearContainer("password-match-error")
  } else if (input.id === "birthDate" || input.id === "facultyId") {
    const errorContainer = input.parentElement?.querySelector(".error-container")
    if (errorContainer) errorContainer.remove()
  }
}

function validateNameInput(input) {
  if (!input) return false
  return /^[A-Za-z\s]+$/.test(input.value.trim())
}

function validateMiddleInitial(input) {
  if (!input) return false
  const value = input.value.trim()
  return value === "" || /^[A-Za-z]$/.test(value)
}

function validateAgeInput(input) {
  if (!input) return false
  const age = Number.parseInt(input.value)
  return !isNaN(age) && age >= 16 && age <= 100
}

function calculateAge(birthdate) {
  if (!birthdate) return null
  const birthDate = new Date(birthdate)
  const today = new Date()

  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  
  return age
}

async function checkFacultyIdExists(facultyId) {
  if (!facultyId) return false

  try {
    const facultyRef = collection(db, "faculty")
    const q = query(facultyRef, where("school.id", "==", facultyId))
    const querySnapshot = await getDocs(q)
    return !querySnapshot.empty
  } catch (error) {
    console.error("Error checking faculty ID:", error)
    return false
  }
}

function checkPasswordStrength(password) {
  if (!password)
    return {
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false,
    score: 0,
    isValid: false,
      feedback: "Password is required",
    }
  
  const strength = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }

  const missingRequirements = []
  if (!strength.length) missingRequirements.push("at least 8 characters")
  if (!strength.upper) missingRequirements.push("one uppercase letter")
  if (!strength.lower) missingRequirements.push("one lowercase letter")
  if (!strength.number) missingRequirements.push("one number")
  if (!strength.special) missingRequirements.push("one special character")
  
  return {
    ...strength,
    score: Object.values(strength).filter(Boolean).length,
    isValid: Object.values(strength).every((rule) => rule),
    feedback:
      missingRequirements.length > 0
      ? `Password must contain: ${missingRequirements.join(", ")}` 
        : "Password meets all requirements",
  }
}

async function checkEmailAvailability(email) {
  try {
    // Check Firebase Auth for existing accounts
    const methods = await fetchSignInMethodsForEmail(auth, email)
    if (methods.length > 0) {
      throw new Error("Email already registered in Auth")
    }

    // Also check Firestore for any pending registrations
    const studentsRef = collection(db, "students")
    const facultyRef = collection(db, "faculty")

    const [studentQuery, facultyQuery] = await Promise.all([
      getDocs(query(studentsRef, where("account.email", "==", email))),
      getDocs(query(facultyRef, where("account.email", "==", email))),
    ])

    if (!studentQuery.empty || !facultyQuery.empty) {
      throw new Error("Email already registered in Firestore")
    }

    return true
  } catch (error) {
    console.error("Error checking email availability:", error)
    throw error
  }
}

// Enhanced email validation with real-time checking
async function validateEmailRealTime(emailInput) {
  const email = emailInput.value.trim()
  const submitButton = document.getElementById("submitButton")

  if (!email) {
    clearError(emailInput)
    return true
  }

  // Basic format validation
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError(emailInput, "Please enter a valid email address")
    if (submitButton) submitButton.disabled = true
    return false
  }

  // Domain validation
  if (!email.toLowerCase().endsWith(".com") && !email.toLowerCase().endsWith(".edu.ph")) {
    showError(emailInput, "Please use a valid .com or .edu.ph email address")
    if (submitButton) submitButton.disabled = true
    return false
  }

  // Check availability
  try {
    await checkEmailAvailability(email)
    clearError(emailInput)
    if (submitButton) submitButton.disabled = false
    return true
  } catch (error) {
    if (error.message === "Email already registered in Auth" || error.message === "Email already registered in Firestore") {
      showError(emailInput, "This email is already registered. Please use a different email.")
    } else {
      showError(emailInput, "Unable to verify email availability. Please try again.")
    }
    if (submitButton) submitButton.disabled = true
    return false
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("facultySignupForm")
  if (!form) return

  const familyNameInput = document.getElementById("familyName")
  const givenNameInput = document.getElementById("givenName")
  const middleInitialInput = document.getElementById("middleInitial")
  const ageInput = document.getElementById("age")
  const facultyIdInput = document.getElementById("facultyId")
  const birthDateInput = document.getElementById("birthDate")
  const sexSelect = document.getElementById("sex")
  const emailInput = document.getElementById("email")
  const password = document.getElementById("password")
  const confirmPassword = document.getElementById("confirm-password")
  const strengthDisplay = document.getElementById("password-strength")
  const passwordRules = document.getElementById("password-rules")
  const submitButton = document.getElementById("submitButton")

  // Track email validation state
  let emailValidationInProgress = false
  let emailIsValid = false

  // Restore form data if it exists
  const restoreFormData = () => {
    const savedData = sessionStorage.getItem("tempUserData")
    if (savedData) {
      const userData = JSON.parse(savedData)

      if (userData.personal) {
        familyNameInput.value = userData.personal.familyName || ""
        givenNameInput.value = userData.personal.givenName || ""
        middleInitialInput.value = userData.personal.middleInitial || ""
        ageInput.value = userData.personal.age || ""
        birthDateInput.value = userData.personal.birthDate || ""
        sexSelect.value = userData.personal.sex || ""
      }

      if (userData.school) {
        facultyIdInput.value = userData.school.id || ""
      }

      if (userData.account) {
        emailInput.value = userData.account.email || ""
        password.value = atob(userData.account.passwordHash) || ""
        confirmPassword.value = atob(userData.account.passwordHash) || ""
      }
    }
  }

  // Call restore function when page loads
  restoreFormData()

  initializePasswordFields()

  if (ageInput) {
    ageInput.readOnly = true
    ageInput.style.backgroundColor = "#f0f0f0"
    ageInput.style.color = "#666"
    ageInput.style.cursor = "not-allowed"
  }

  if (facultyIdInput) {
    facultyIdInput.addEventListener("input", function () {
      this.value = this.value.replace(/\D/g, "").substring(0, 12)
    })

    facultyIdInput.addEventListener("blur", async function () {
      if (!this.value) {
        showError(this, "Faculty ID is required.")
      } else if (this.value.length < 8) {
        showError(this, "Faculty ID must be at least 8 digits.")
      } else {
        try {
          const idExists = await checkFacultyIdExists(this.value.trim())
          if (idExists) {
            showError(this, "This Faculty ID is already registered.")
          } else {
            clearError(this)
          }
        } catch (error) {
          showError(this, "Error validating Faculty ID.")
        }
      }
    })
  }

  if (birthDateInput) {
    birthDateInput.addEventListener("change", function () {
      const birthDate = new Date(this.value)
      const currentYear = new Date().getFullYear()
      const birthYear = birthDate.getFullYear()
      const age = calculateAge(this.value)
      
      if (birthYear > currentYear - 16) {
        showError(this, "Invalid Birthdate. Please try again.")
        this.value = ""
        if (ageInput) ageInput.value = ""
      } else if (age && ageInput) {
        ageInput.value = age
        clearError(this)
      }
    })
  }

  // Enhanced email validation with debouncing
  let emailTimeout
  if (emailInput) {
    emailInput.addEventListener("input", function () {
      clearTimeout(emailTimeout)
      emailIsValid = false
      if (submitButton) submitButton.disabled = true

      const email = this.value.trim()
      if (!email) {
        clearError(this)
        return
      }

      // Basic format validation
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError(this, "Please enter a valid email address")
        return
      }

      if (!email.toLowerCase().endsWith(".com") && !email.toLowerCase().endsWith(".edu.ph")) {
        showError(this, "Please use a valid .com or .edu.ph email address")
        return
      }

      // Clear previous errors for valid format
      clearError(this)

      // Debounced availability check
      emailTimeout = setTimeout(async () => {
        if (this.value.trim() === email) {
          // Only check if value hasn't changed
          emailValidationInProgress = true
          try {
            await checkEmailAvailability(email)
            if (this.value.trim() === email) {
              clearError(this)
              emailIsValid = true
              if (submitButton) submitButton.disabled = false
            }
          } catch (error) {
            if (this.value.trim() === email) {
              if (error.message === "Email already registered in Auth" || error.message === "Email already registered in Firestore") {
                showError(this, "This email is already registered. Please use a different email.")
      } else {
                showError(this, "Unable to verify email availability. Please try again.")
              }
              emailIsValid = false
              if (submitButton) submitButton.disabled = true
            }
          } finally {
            emailValidationInProgress = false
          }
        }
      }, 1000) // 1 second delay
    })

    emailInput.addEventListener("blur", async function () {
      clearTimeout(emailTimeout)
      const email = this.value.trim()
      if (submitButton) submitButton.disabled = true

      if (!email) {
        showError(this, "Email is required")
        emailIsValid = false
        return
      }

      if (!emailValidationInProgress) {
        emailValidationInProgress = true
        try {
          emailIsValid = await validateEmailRealTime(this)
        } finally {
          emailValidationInProgress = false
        }
      }
    })
  }
  ;[familyNameInput, givenNameInput].forEach((input) => {
    if (input) {
      input.addEventListener("input", function () {
        this.value = this.value.replace(/[^A-Za-z\s]/g, "")
      })
    }
  })

  if (middleInitialInput) {
    middleInitialInput.addEventListener("input", function () {
      this.value = this.value.replace(/[^A-Za-z]/g, "").substring(0, 1)
    })
  }

  if (password) {
    password.addEventListener("focus", () => {
      if (passwordRules) passwordRules.style.display = "block"
      if (strengthDisplay && !strengthDisplay.querySelector(".error-message")) {
        strengthDisplay.style.display = "block"
      }
    })

    password.addEventListener("blur", function () {
      if (passwordRules) passwordRules.style.display = "none"
      
      if (!this.value) {
        showError(this, "Password is required")
        return
      }
      
      const { isValid, feedback } = checkPasswordStrength(this.value)
      if (!isValid) {
        showError(this, feedback)
      } else {
        clearError(this)
        // Only hide strength if no error is shown
        if (strengthDisplay && !strengthDisplay.querySelector(".error-message")) {
          strengthDisplay.style.display = "none"
        }
      }
    })

    password.addEventListener("input", function () {
      const value = this.value
      const { length, upper, lower, number, special, score } = checkPasswordStrength(value)
      
      // Clear any previous strength text if there's an error message present
      if (strengthDisplay) {
        // Remove any previous strength text but keep error messages
        const errorMsg = strengthDisplay.querySelector(".error-message")
        strengthDisplay.innerHTML = ""
        if (errorMsg) strengthDisplay.appendChild(errorMsg)
        
        if (value) {
          const strengthText = ["Weak", "Medium", "Strong"][Math.min(2, Math.floor(score / 2))]
          const strengthColor = ["red", "orange", "green"][Math.min(2, Math.floor(score / 2))]
          
          // Only show strength if no error message
          if (!errorMsg) {
            const strengthSpan = document.createElement("span")
            strengthSpan.className = "strength-text"
            strengthSpan.textContent = `Password Strength: ${strengthText}`
            strengthSpan.style.color = strengthColor
            strengthDisplay.appendChild(strengthSpan)
            strengthDisplay.style.display = "block"
          }
        }
      }
      
      if (passwordRules) {
        document.getElementById("rule-length").style.color = length ? "green" : "red"
        document.getElementById("rule-uppercase").style.color = upper ? "green" : "red"
        document.getElementById("rule-lowercase").style.color = lower ? "green" : "red"
        document.getElementById("rule-number").style.color = number ? "green" : "red"
        document.getElementById("rule-special").style.color = special ? "green" : "red"
      }
    })
  }

  if (confirmPassword && password) {
    confirmPassword.addEventListener("input", function () {
      if (!this.value) {
        showError(this, "Please confirm your password.")
      } else if (this.value && password.value && this.value !== password.value) {
        showError(this, "Passwords do not match.")
        showError(password, "Passwords do not match.")
      } else {
        clearError(this)
        clearError(password)
      }
    })

    confirmPassword.addEventListener("blur", function () {
      if (!this.value) {
        showError(this, "Please confirm your password.")
      } else if (this.value && password.value && this.value !== password.value) {
        showError(this, "Passwords do not match. Please try again.")
        showError(password, "Passwords do not match. Please try again.")
      }
    })
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault()

    // Disable submit button and show loading
    if (submitButton) {
      submitButton.disabled = true
      submitButton.innerHTML = `
        <span class="loading-spinner"></span>
        Validating...
      `
      submitButton.style.opacity = "0.8"
    }

    let isValid = true

    if (!familyNameInput.value.trim()) {
      showError(familyNameInput, "Family name is required.")
      isValid = false
    }
    if (!givenNameInput.value.trim()) {
      showError(givenNameInput, "Given name is required.")
      isValid = false
    }

    if (!birthDateInput.value) {
      showError(birthDateInput, "Birthdate is required.")
      isValid = false
    } else {
      const birthDate = new Date(birthDateInput.value)
      const currentYear = new Date().getFullYear()
      const birthYear = birthDate.getFullYear()
      
      if (birthYear > currentYear - 16) {
        showError(birthDateInput, "Invalid Birthdate. Please try again.")
        isValid = false
      }
    }
    
    if (!facultyIdInput.value) {
      showError(facultyIdInput, "Faculty ID is required")
      isValid = false
    } else if (facultyIdInput.value.length < 8) {
      showError(facultyIdInput, "Faculty ID must be at least 8 digits")
      isValid = false
    }

    // Enhanced email validation
    if (!emailInput || !emailInput.value.trim()) {
      showError(emailInput, "Email is required")
      isValid = false
    } else {
      // Wait for any ongoing email validation to complete
      if (emailValidationInProgress) {
        submitButton.innerHTML = `
          <span class="loading-spinner"></span>
          Checking Email...
        `

        // Wait for validation to complete
        while (emailValidationInProgress) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }

      // Final email validation check
      if (!emailIsValid) {
        const finalEmailCheck = await validateEmailRealTime(emailInput)
        if (!finalEmailCheck) {
          isValid = false
        }
      }
    }
    
    if (!password.value) {
      showError(password, "Password is required")
      isValid = false
    } else {
      const { isValid: isPasswordValid } = checkPasswordStrength(password.value)
      if (!isPasswordValid) {
        showError(password, "Password does not meet requirements")
        isValid = false
      }
    }
    if (!confirmPassword.value) {
      showError(confirmPassword, "Please confirm your password")
      isValid = false
    } else if (password.value !== confirmPassword.value) {
      showError(confirmPassword, "Passwords do not match")
      showError(password, "Passwords do not match")
      isValid = false
    }
    
    if (!isValid) {
      if (submitButton) {
        submitButton.disabled = false
        submitButton.innerHTML = "Next"
        submitButton.style.opacity = "1"
      }

      const firstError = form.querySelector(".error")
      if (firstError) {
        firstError.scrollIntoView({ behavior: "smooth", block: "center" })
      }
      return
    }

    try {
      // Check email and faculty ID availability
      const emailAvailable = await checkEmailAvailability(emailInput.value.trim())
      if (!emailAvailable) {
        if (submitButton) {
          submitButton.disabled = false
          submitButton.innerHTML = "Next"
          submitButton.style.opacity = "1"
        }
        return
      }
      const idExists = await checkFacultyIdExists(facultyIdInput.value.trim())
      if (idExists) {
        if (submitButton) {
          submitButton.disabled = false
          submitButton.innerHTML = "Next"
          submitButton.style.opacity = "1"
        }
        return
      }
      // Store user data temporarily in sessionStorage
      const userData = {
        personal: {
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim(),
          age: Number.parseInt(ageInput.value),
          birthDate: birthDateInput.value,
          sex: sexSelect.value,
        },
        school: {
          id: facultyIdInput.value.trim(),
        },
        account: {
          email: emailInput.value.trim(),
          passwordHash: btoa(password.value),
          createdAt: new Date().toISOString(),
          userType: "faculty",
          status: "pending",
        },
      }
      sessionStorage.setItem("tempUserData", JSON.stringify(userData))
      submitButton.innerHTML = `
        <span class="loading-spinner"></span>
        Proceeding...
      `
      window.location.href = "../DocumentSubFaculty/DocumentSubFaculty.html"
    } catch (error) {
      console.error("Registration error:", error)

      if (submitButton) {
        submitButton.disabled = false
        submitButton.innerHTML = "Next"
        submitButton.style.opacity = "1"
      }

      if (error.message === "Duplicate faculty ID") {
        showError(facultyIdInput, "This Faculty ID is already registered.")
      } else if (error.message === "Email already in use") {
        showError(emailInput, "This email is already registered. Please use a different email.")
      } else {
        showError(emailInput, "Registration failed. Please try again.")
      }
    }
  })
})
