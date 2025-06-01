import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, fetchSignInMethodsForEmail } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import {
  getFirestore,
  doc,
  setDoc,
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

// Global functions accessible from HTML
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

window.filterPrograms = () => {
  const selectedCollege = document.getElementById("college")?.value
  const programSelect = document.getElementById("program")
  const yearSelect = document.getElementById("yearLevel")

  if (!programSelect || !yearSelect) return

  // Store current selections
  const currentProgram = programSelect.value
  const currentYear = yearSelect.value

  // Enable/disable program select based on college selection
  programSelect.disabled = !selectedCollege

  // Filter programs based on selected college
  Array.from(programSelect.options).forEach((option) => {
    const belongsTo = option.dataset.college
    if (!belongsTo) return

    const shouldShow = belongsTo === selectedCollege
    option.style.display = shouldShow ? "block" : "none"
    option.disabled = !shouldShow
  })

  // Restore previous program selection if still valid
  if (currentProgram && programSelect.querySelector(`option[value="${currentProgram}"]:not([disabled])`)) {
    programSelect.value = currentProgram
  } else {
    programSelect.selectedIndex = 0
  }

  // Filter year levels based on college type
  Array.from(yearSelect.options).forEach((option) => {
    const yearCollege = option.dataset.college
    if (!yearCollege) return

    const shouldShow =
      (selectedCollege === "SHS" && yearCollege === "SHS") || (selectedCollege !== "SHS" && yearCollege === "College")
    option.style.display = shouldShow ? "block" : "none"
    option.disabled = !shouldShow
  })

  // Restore previous year selection if still valid
  if (currentYear && yearSelect.querySelector(`option[value="${currentYear}"]:not([disabled])`)) {
    yearSelect.value = currentYear
  } else {
    yearSelect.selectedIndex = 0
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
  } else if (input.id === "birthDate" || input.id === "schoolId") {
    let errorContainer = input.parentElement?.querySelector(".error-container")
    if (!errorContainer) {
      errorContainer = document.createElement("div")
      errorContainer.className = "error-container"
      input.parentElement?.appendChild(errorContainer)
    }
    errorContainer.appendChild(errorElement)
  }

  if (["birthDate", "schoolId", "email", "password", "confirm-password"].includes(input.id)) {
    input.classList.add("error")
  }
}

function clearError(input) {
  if (!input) return

  if (["birthDate", "schoolId", "email", "password", "confirm-password"].includes(input.id)) {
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
  } else if (input.id === "birthDate" || input.id === "schoolId") {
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
  return !isNaN(age) && age >= 16 && age <= 60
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

async function checkSchoolIdExists(schoolId) {
  if (!schoolId) return false

  try {
    const studentsRef = collection(db, "students")
    const q = query(studentsRef, where("school.id", "==", schoolId))
    const querySnapshot = await getDocs(q)
    return !querySnapshot.empty
  } catch (error) {
    console.error("Error checking school ID:", error)
    return false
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

async function storeStudentData(user, password) {
  if (!user) return

  const familyNameInput = document.getElementById("familyName")
  const givenNameInput = document.getElementById("givenName")
  const middleInitialInput = document.getElementById("middleInitial")
  const ageInput = document.getElementById("age")
  const birthDateInput = document.getElementById("birthDate")
  const sexSelect = document.getElementById("sex")
  const schoolIdInput = document.getElementById("schoolId")
  const collegeSelect = document.getElementById("college")
  const programSelect = document.getElementById("program")
  const yearLevelSelect = document.getElementById("yearLevel")
  const emailInput = document.getElementById("email")

  const studentData = {
    personal: {
      familyName: familyNameInput?.value.trim() || "",
      givenName: givenNameInput?.value.trim() || "",
      middleInitial: middleInitialInput?.value.trim() || "",
      age: Number.parseInt(ageInput?.value) || 0,
      birthDate: birthDateInput?.value || "",
      sex: sexSelect?.value || "",
    },
    school: {
      id: schoolIdInput?.value.trim() || "",
      college: collegeSelect?.value || "",
      program: programSelect?.value || "",
      yearLevel: yearLevelSelect?.value || "",
    },
    account: {
      email: emailInput?.value.trim() || "",
      uid: user.uid,
      createdAt: new Date().toISOString(),
      status: "active",
      userType: "student",
      passwordHash: btoa(password), // Store hashed password
    },
  }

  await setDoc(doc(db, "students", user.uid), studentData)
  return studentData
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
  const form = document.getElementById("studentSignupForm")
  if (!form) return

  // Form elements
  const familyNameInput = document.getElementById("familyName")
  const givenNameInput = document.getElementById("givenName")
  const middleInitialInput = document.getElementById("middleInitial")
  const ageInput = document.getElementById("age")
  const schoolIdInput = document.getElementById("schoolId")
  const birthDateInput = document.getElementById("birthDate")
  const sexSelect = document.getElementById("sex")
  const emailInput = document.getElementById("email")
  const password = document.getElementById("password")
  const confirmPassword = document.getElementById("confirm-password")
  const collegeSelect = document.getElementById("college")
  const programSelect = document.getElementById("program")
  const yearLevelSelect = document.getElementById("yearLevel")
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
        schoolIdInput.value = userData.school.id || ""
        collegeSelect.value = userData.school.college || ""
        programSelect.value = userData.school.program || ""
        yearLevelSelect.value = userData.school.yearLevel || ""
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
  window.filterPrograms()

  if (collegeSelect) {
    collegeSelect.addEventListener("change", window.filterPrograms)
  }

  if (ageInput) {
    ageInput.readOnly = true
    ageInput.style.backgroundColor = "#f0f0f0"
    ageInput.style.color = "#666"
    ageInput.style.cursor = "not-allowed"
  }

  if (schoolIdInput) {
    schoolIdInput.addEventListener("input", function () {
      this.value = this.value.replace(/\D/g, "").substring(0, 12)
    })

    schoolIdInput.addEventListener("blur", async function () {
      if (!this.value || this.value.length < 8) {
        showError(this, "School ID must be at least 8 digits.")
      } else {
        try {
          const idExists = await checkSchoolIdExists(this.value.trim())
          if (idExists) {
            showError(this, "This School ID is already registered.")
          } else {
            clearError(this)
          }
        } catch (error) {
          showError(this, "Error validating School ID.")
        }
      }
    })
  }

  if (birthDateInput) {
    birthDateInput.addEventListener("change", function () {
      const currentYear = new Date().getFullYear()
      const birthDate = new Date(this.value)
      const birthYear = birthDate.getFullYear()
      const age = calculateAge(this.value)

      if (birthYear > currentYear - 16) {
        showError(this, "Invalid Birthdate. Must be at least 16 years old.")
        this.value = ""
        if (ageInput) ageInput.value = ""
      } else if (birthYear < currentYear - 60) {
        showError(this, "Invalid Birthdate. Age must not exceed 60 years old.")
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

      if (this.value === "") {
        showError(this, "Password is required.")
        return
      }

      const strengthCheck = checkPasswordStrength(this.value)
      if (!strengthCheck.isValid) {
        showError(this, strengthCheck.feedback)
      } else if (strengthCheck.score < 3) {
        showError(this, "Password is too weak. Please make it stronger.")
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
      if (this.value && password.value) {
        if (this.value !== password.value) {
          showError(this, "Passwords do not match.")
        } else {
          clearError(this)
        }
      } else {
        clearError(this)
      }
    })

    confirmPassword.addEventListener("blur", function () {
      if (this.value && password.value && this.value !== password.value) {
        showError(this, "Passwords do not match. Please try again.")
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
        Validating Email...
      `
      submitButton.style.opacity = "0.8"
    }

    let isValid = true

    // Validate all required fields
    if (!familyNameInput || !validateNameInput(familyNameInput)) {
      showError(familyNameInput, "Please enter a valid family name (letters only)")
      isValid = false
    }

    if (!givenNameInput || !validateNameInput(givenNameInput)) {
      showError(givenNameInput, "Please enter a valid given name (letters only)")
      isValid = false
    }

    if (middleInitialInput && !validateMiddleInitial(middleInitialInput)) {
      showError(middleInitialInput, "Middle initial must be a single letter or empty")
      isValid = false
    }

    if (!birthDateInput || !birthDateInput.value) {
      showError(birthDateInput, "Please select a valid birth date")
      isValid = false
    }

    if (!ageInput || !validateAgeInput(ageInput)) {
      showError(ageInput, "Age must be between 16 and 60 years old")
      isValid = false
    }

    if (!sexSelect || !sexSelect.value) {
      showError(sexSelect, "Please select your sex")
      isValid = false
    }

    if (!schoolIdInput || !schoolIdInput.value.trim()) {
      showError(schoolIdInput, "Please enter your School ID")
      isValid = false
    }

    if (!collegeSelect || !collegeSelect.value) {
      showError(collegeSelect, "Please select your college")
      isValid = false
    }

    if (!programSelect || !programSelect.value) {
      showError(programSelect, "Please select your program")
      isValid = false
    }

    if (!yearLevelSelect || !yearLevelSelect.value) {
      showError(yearLevelSelect, "Please select your year level")
      isValid = false
    }

    // Enhanced email validation
    if (!emailInput || !emailInput.value.trim()) {
      showError(emailInput, "Please enter your email")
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

    if (!password || !password.value) {
      showError(password, "Password is required")
      isValid = false
    } else {
      const { isValid: isPasswordValid } = checkPasswordStrength(password.value)
      if (!isPasswordValid) {
        showError(password, "Password does not meet requirements")
        isValid = false
      }
    }

    if (!confirmPassword || !confirmPassword.value) {
      showError(confirmPassword, "Please confirm your password")
      isValid = false
    } else if (password.value !== confirmPassword.value) {
      showError(confirmPassword, "Passwords do not match")
      isValid = false
    } else {
      clearError(confirmPassword)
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
      // Update button text for final checks
      submitButton.innerHTML = `
        <span class="loading-spinner"></span>
        Final Validation...
      `

      // Final comprehensive email availability check
      const isEmailAvailable = await checkEmailAvailability(emailInput.value.trim())
      if (!isEmailAvailable) {
        showError(emailInput, "This email is already registered. Please use a different email.")
        throw new Error("Email already in use")
      }

      // Verify school ID is unique
      const idExists = await checkSchoolIdExists(schoolIdInput.value.trim())
      if (idExists) {
        showError(schoolIdInput, "This School ID is already registered.")
        throw new Error("Duplicate school ID")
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
          id: schoolIdInput.value.trim(),
          college: collegeSelect.value,
          program: programSelect.value,
          yearLevel: yearLevelSelect.value,
        },
        account: {
          email: emailInput.value.trim(),
          passwordHash: btoa(password.value),
          createdAt: new Date().toISOString(),
          userType: "student",
          status: "pending",
        },
      }

      // Store data in sessionStorage
      sessionStorage.setItem("tempUserData", JSON.stringify(userData))

      // Update button for success
      submitButton.innerHTML = `
        <span class="loading-spinner"></span>
        Proceeding...
      `

      // Redirect to document submission page
      window.location.href = "../DocumentSubStudent/DocumentSubStudent.html"
    } catch (error) {
      console.error("Registration error:", error)

      if (submitButton) {
        submitButton.disabled = false
        submitButton.innerHTML = "Next"
        submitButton.style.opacity = "1"
      }

      if (error.message === "Duplicate school ID") {
        showError(schoolIdInput, "This School ID is already registered.")
      } else if (error.message === "Email already in use") {
        showError(emailInput, "This email is already registered. Please use a different email.")
      } else {
        showError(emailInput, "Registration failed. Please try again.")
      }
    }
  })
})
