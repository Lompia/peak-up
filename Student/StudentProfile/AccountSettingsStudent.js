import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import {
  getAuth,
  onAuthStateChanged,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import {
  getFirestore,
  doc,
  getDoc,
  updateDoc,
  setDoc,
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

const loadingIndicator = document.getElementById("loading-indicator")
const errorContainer = document.getElementById("error-container")
const contentContainer = document.querySelector(".content-container")

// Form elements
const emailInput = document.getElementById("email")
const currentPasswordInput = document.getElementById("current-password")
const newPasswordInput = document.getElementById("new-password")
const confirmPasswordInput = document.getElementById("confirm-password")
const saveButton = document.getElementById("save-changes")
const passwordStrengthIndicator = document.getElementById("password-strength")
const passwordRules = document.getElementById("password-rules")

// Personal Information Fields
const familyNameInput = document.getElementById("family-name")
const givenNameInput = document.getElementById("given-name")
const middleInitialInput = document.getElementById("middle-initial")
const ageInput = document.getElementById("age")
const birthDateInput = document.getElementById("birth-date")
const sexInput = document.getElementById("sex")

// School Information Fields
const studentIdInput = document.getElementById("student-id")
const collegeInput = document.getElementById("college")
const programInput = document.getElementById("program")
const yearLevelInput = document.getElementById("year-level")

// Validation Manager Class
class ValidationManager {
  constructor() {
    this.errors = new Map()
    this.validators = {
      email: (value) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        return {
          isValid: emailRegex.test(value),
          message: "Please enter a valid email address",
        }
      },
      name: (value) => {
        const nameRegex = /^[A-Za-z]+$/
        return {
          isValid: nameRegex.test(value),
          message: "Please enter a valid name (letters only)",
        }
      },
      age: (value) => {
        const age = Number.parseInt(value)
        return {
          isValid: !isNaN(age) && age >= 16 && age <= 60,
          message: "Age must be between 16 and 60 years old",
        }
      },
      middleInitial: (value) => {
        if (!value) return { isValid: true }
        return {
          isValid: /^[A-Za-z]$/.test(value),
          message: "Middle initial must be a single letter or empty",
        }
      },
      required: (value) => ({
        isValid: value && value.trim().length > 0,
        message: "This field is required",
      }),
    }
  }

  validateField(input, rules) {
    if (!input) return false

    const value = input.value.trim()
    let isValid = true
    let errorMessage = ""

    // Clear previous errors
    this.clearError(input)

    // Apply each validation rule
    for (const rule of rules) {
      const validator = this.validators[rule]
      if (!validator) continue

      const result = validator(value)
      if (!result.isValid) {
        isValid = false
        errorMessage = result.message
        break
      }
    }

    if (!isValid) {
      this.showError(input, errorMessage)
      return false
    }

    return true
  }

  showError(input, message, customId = '') {
    if (!input) return

    // Clear any existing error for this input
    this.clearError(input)
    
    // Create error element
    const errorElement = document.createElement("div")
    const errorId = customId || `${input.id}-error`
    errorElement.id = errorId
    errorElement.className = "error-message show"
    errorElement.innerHTML = `
      <i class="fas fa-exclamation-circle"></i>
      <span>${message}</span>
    `

    // Find or create error container
    let errorContainer = input.parentElement?.querySelector(".error-container")
    if (!errorContainer) {
      errorContainer = document.createElement("div")
      errorContainer.className = "error-container"
      
      // Insert the error container after the input's parent (password-input-container)
      const inputContainer = input.closest('.password-input-container') || input.parentElement
      inputContainer.parentNode.insertBefore(errorContainer, inputContainer.nextSibling)
    }
    
    // Clear any existing errors in the container
    errorContainer.innerHTML = ''
    errorContainer.appendChild(errorElement)
    
    // Add error class to input
    input.classList.add("error")
    
    // Scroll to the error
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 100)
    
    // Store error in map
    this.errors.set(input.id, { message, element: errorElement })
    
    return errorElement
  }

  clearError(input) {
    if (!input) return

    input.classList.remove("error")
    input.style.borderColor = ""
    input.style.backgroundColor = ""

    // Find the error container that's a sibling of the input's container
    const inputContainer = input.closest('.password-input-container') || input.parentElement
    const errorContainer = inputContainer?.nextElementSibling?.classList?.contains('error-container') 
      ? inputContainer.nextElementSibling 
      : null

    if (errorContainer) {
      // Remove the specific error message
      const errorId = `${input.id}-error`
      const errorElement = errorContainer.querySelector(`#${errorId}`)
      
      if (errorElement) {
        errorContainer.removeChild(errorElement)
      }
      
      // If no more errors in container, remove it
      if (errorContainer.children.length === 0) {
        errorContainer.remove()
      }
    }

    // Remove error from map
    this.errors.delete(input.id)
  }

  hasErrors() {
    return this.errors.size > 0
  }

  clearAllErrors() {
    this.errors.clear()
    document.querySelectorAll(".error-container").forEach((container) => container.remove())
    document.querySelectorAll(".error").forEach((input) => {
      input.classList.remove("error")
      input.style.borderColor = ""
      input.style.backgroundColor = ""
    })
  }
}

// Create a single instance of ValidationManager
const validationManager = new ValidationManager()

function showLoadingState(isLoading) {
  // Create or get loading overlay
  let loadingOverlay = document.getElementById("loading-overlay")

  if (isLoading) {
    if (!loadingOverlay) {
      loadingOverlay = document.createElement("div")
      loadingOverlay.id = "loading-overlay"
      loadingOverlay.style.position = "fixed"
      loadingOverlay.style.top = "0"
      loadingOverlay.style.left = "0"
      loadingOverlay.style.width = "100%"
      loadingOverlay.style.height = "100%"
      loadingOverlay.style.backgroundColor = "rgba(0,0,0,0.3)"
      loadingOverlay.style.display = "flex"
      loadingOverlay.style.justifyContent = "center"
      loadingOverlay.style.alignItems = "center"
      loadingOverlay.style.zIndex = "9999"

      const spinner = document.createElement("div")
      spinner.style.width = "50px"
      spinner.style.height = "50px"
      spinner.style.border = "5px solid #f3f3f3"
      spinner.style.borderTop = "5px solid #4CAF50"
      spinner.style.borderRadius = "50%"
      spinner.style.animation = "spin 1s linear infinite"

      // Add keyframes for spinner animation
      const style = document.createElement("style")
      style.textContent = `
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `
      document.head.appendChild(style)

      loadingOverlay.appendChild(spinner)
      document.body.appendChild(loadingOverlay)
    } else {
      loadingOverlay.style.display = "flex"
    }
  } else if (loadingOverlay) {
    loadingOverlay.style.display = "none"
  }
}

function showMessage(message, type = "success") {
  const existingMessages = document.querySelectorAll(".message")
  existingMessages.forEach((msg) => msg.remove())

  const messageDiv = document.createElement("div")
  messageDiv.className = `message ${type}-message`
  messageDiv.style.position = "fixed"
  messageDiv.style.top = "20px"
  messageDiv.style.right = "20px"
  messageDiv.style.padding = "12px 20px"
  messageDiv.style.borderRadius = "4px"
  messageDiv.style.backgroundColor = type === "error" ? "#f44336" : "#4CAF50"
  messageDiv.style.color = "white"
  messageDiv.style.boxShadow = "0 2px 10px rgba(0,0,0,0.2)"
  messageDiv.style.zIndex = "1000"
  messageDiv.style.transition = "opacity 0.5s ease"

  messageDiv.innerHTML = `
        <i class="fas ${type === "error" ? "fa-exclamation-circle" : "fa-check-circle"}" 
           style="margin-right: 8px;"></i>
        <span>${message}</span>
    `

  document.body.appendChild(messageDiv)

  setTimeout(() => {
    messageDiv.style.opacity = "0"
    setTimeout(() => messageDiv.remove(), 500)
  }, 3000)
}

function checkPasswordStrength(password) {
  if (!password) {
    return {
      length: false,
      upper: false,
      lower: false,
      number: false,
      special: false,
      score: 0,
      isValid: false,
      message: 'Password is required',
      errorElement: 'new-password-error'
    }
  }

  const criteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }

  const score = Object.values(criteria).filter(Boolean).length
  const isValid = Object.values(criteria).every(Boolean)
  
  // Generate a user-friendly message about missing requirements
  const missingRequirements = []
  if (!criteria.length) missingRequirements.push('at least 8 characters')
  if (!criteria.upper) missingRequirements.push('one uppercase letter')
  if (!criteria.lower) missingRequirements.push('one lowercase letter')
  if (!criteria.number) missingRequirements.push('one number')
  if (!criteria.special) missingRequirements.push('one special character')
  
  const message = missingRequirements.length > 0 
    ? `Password must contain: ${missingRequirements.join(', ')}`
    : 'Password meets all requirements'

  return {
    ...criteria,
    score,
    isValid,
    message: isValid ? 'Password is strong' : message,
    errorElement: 'new-password-error'
  }
}

// Add filterPrograms function before loadUserData
window.filterPrograms = () => {
  const selectedCollege = document.getElementById("college")?.value
  const programSelect = document.getElementById("program")
  const yearSelect = document.getElementById("year-level")

  if (!programSelect || !yearSelect) return

  // Store current selections
  const currentProgram = programSelect.value
  const currentYear = yearSelect.value

  // Check if the fields should be enabled (only if college is selected AND section is being edited)
  const schoolSection = document.querySelector('.edit-btn[data-section="school"]')
  const isEditing = schoolSection?.classList.contains("editing")

  // Always disable by default
  programSelect.disabled = true
  yearSelect.disabled = true

  // If no college is selected or section is not being edited, reset and keep disabled
  if (!selectedCollege || !isEditing) {
    if (!selectedCollege) {
      programSelect.selectedIndex = 0
      yearSelect.selectedIndex = 0
    }
    return
  }

  // Enable fields only if we're editing and have a college selected
  programSelect.disabled = false
  yearSelect.disabled = false

  // Filter programs based on selected college
  Array.from(programSelect.options).forEach((option) => {
    const belongsTo = option.dataset.college
    if (!belongsTo) return

    const shouldShow = belongsTo === selectedCollege
    option.style.display = shouldShow ? "" : "none"
    option.disabled = !shouldShow
  })

  // Restore previous program selection if still valid
  const validProgramOption = programSelect.querySelector(`option[value="${currentProgram}"]:not([disabled])`)
  if (currentProgram && validProgramOption) {
    programSelect.value = currentProgram
  } else {
    programSelect.selectedIndex = 0
  }

  // Filter year levels based on college type
  Array.from(yearSelect.options).forEach((option) => {
    const yearCollege = option.dataset.college
    if (!yearCollege) return

    let shouldShow = false
    if (selectedCollege === "SHS") {
      shouldShow = yearCollege === "SHS"
    } else {
      shouldShow = yearCollege === "College"
    }

    option.style.display = shouldShow ? "" : "none"
    option.disabled = !shouldShow
  })

  // Restore previous year selection if still valid
  const validYearOption = yearSelect.querySelector(`option[value="${currentYear}"]:not([disabled])`)
  if (currentYear && validYearOption) {
    yearSelect.value = currentYear
  } else {
    const firstValidOption = Array.from(yearSelect.options).find((opt) => !opt.disabled && opt.value !== "")
    yearSelect.value = firstValidOption ? firstValidOption.value : ""
  }
}

// Add this function after the ValidationManager class
function calculateAge(birthDate) {
  const today = new Date()
  const birth = new Date(birthDate)
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--
  }

  return age
}

async function loadUserData(user) {
  try {
    showLoadingState(true)
    const userDoc = await getDoc(doc(db, "students", user.uid))

    if (userDoc.exists()) {
      const userData = userDoc.data()

      // Update Personal Information
      if (familyNameInput) {
        familyNameInput.value = userData.personal?.familyName || ""
      }
      if (givenNameInput) {
        givenNameInput.value = userData.personal?.givenName || ""
      }
      if (middleInitialInput) {
        middleInitialInput.value = userData.personal?.middleInitial || ""
      }
      if (birthDateInput) {
        birthDateInput.value = userData.personal?.birthDate || ""

        // Calculate and update age if birth date is available
        if (userData.personal?.birthDate && ageInput) {
          const calculatedAge = calculateAge(userData.personal.birthDate)
          ageInput.value = calculatedAge
        }
      }
      if (sexInput) {
        // Get the sex value and convert to lowercase to match option values
        const sexValue = (userData.personal?.sex || "").toLowerCase()

        // Check if the value exists in the options
        const optionExists = Array.from(sexInput.options).some((option) => option.value.toLowerCase() === sexValue)

        // Set the value if it exists in options, otherwise default to first option
        sexInput.value = optionExists ? sexValue : sexInput.options[0].value
      }

      // Update School Information sequentially
      const loadSchoolInfo = async () => {
        // 1. First set student ID
        if (studentIdInput) {
          studentIdInput.value = userData.school?.id || ""
        }

        // 2. Set college/school and wait for it to be set
        if (collegeInput && userData.school?.college) {
          // Check if the college value exists in the options
          const collegeOption = Array.from(collegeInput.options).find(
            (option) => option.value === userData.school.college,
          )

          if (collegeOption) {
            collegeInput.value = userData.school.college
            // Wait for college value to be set
            await new Promise((resolve) => setTimeout(resolve, 50))

            // 3. Trigger filterPrograms to update program and year level options
            window.filterPrograms()
            await new Promise((resolve) => setTimeout(resolve, 50))

            // 4. Set program if it exists and belongs to the selected college
            if (programInput && userData.school?.program) {
              const validProgramOption = Array.from(programInput.options).find(
                (option) =>
                  option.value === userData.school.program &&
                  option.dataset.college === userData.school.college &&
                  !option.disabled,
              )

              if (validProgramOption) {
                programInput.value = userData.school.program
                await new Promise((resolve) => setTimeout(resolve, 50))
              } else {
                console.warn(`Program ${userData.school.program} not found for college ${userData.school.college}`)
                programInput.selectedIndex = 0
              }
            }

            // 5. Set year level based on college type
            if (yearLevelInput && userData.school?.yearLevel) {
              console.log("Loading year level:", {
                originalValue: userData.school.yearLevel,
                college: userData.school.college,
              })

              // Convert numeric year level to proper format
              let formattedYearLevel = userData.school.yearLevel
              if (userData.school.college === "SHS") {
                formattedYearLevel =
                  userData.school.yearLevel === "11"
                    ? "Grade 11"
                    : userData.school.yearLevel === "12"
                      ? "Grade 12"
                      : userData.school.yearLevel
              } else {
                formattedYearLevel =
                  userData.school.yearLevel === "1"
                    ? "1st Year"
                    : userData.school.yearLevel === "2"
                      ? "2nd Year"
                      : userData.school.yearLevel === "3"
                        ? "3rd Year"
                        : userData.school.yearLevel === "4"
                          ? "4th Year"
                          : userData.school.yearLevel === "5"
                            ? "5th Year"
                            : userData.school.yearLevel === "6"
                              ? "6th Year"
                              : userData.school.yearLevel === "others"
                                ? "Others"
                                : userData.school.yearLevel
              }

              console.log("Formatted year level:", formattedYearLevel)

              const validYearOption = Array.from(yearLevelInput.options).find((option) => {
                const yearCollege = option.dataset.college
                const isValidYear =
                  (userData.school.college === "SHS" && yearCollege === "SHS") ||
                  (userData.school.college !== "SHS" && yearCollege === "College")
                return option.value === formattedYearLevel && isValidYear && !option.disabled
              })

              console.log("Valid year option found:", validYearOption)

              if (validYearOption) {
                yearLevelInput.value = formattedYearLevel
                console.log("Set year level to:", formattedYearLevel)
              } else {
                // If year level not found, default to first valid option
                const firstValidOption = yearLevelInput.querySelector("option:not([disabled])")
                yearLevelInput.value = firstValidOption ? firstValidOption.value : ""
                console.warn(`Year level ${formattedYearLevel} not valid for college ${userData.school.college}`)
              }
            }
          } else {
            console.warn(`College ${userData.school.college} not found in options`)
            collegeInput.selectedIndex = 0
            programInput.selectedIndex = 0
            yearLevelInput.selectedIndex = 0
          }
        }
      }

      // Execute the sequential loading
      await loadSchoolInfo()

      // Update email field
      if (emailInput) {
        emailInput.value = userData.account?.email || user.email || ""
      }

      // Store the data in sessionStorage for other pages
      sessionStorage.setItem("studentData", JSON.stringify(userData))

      showMessage("Account settings loaded successfully", "success")
    } else {
      showMessage("Account not found", "error")
    }
  } catch (error) {
    console.error("Error loading user data:", error)
    showMessage("Failed to load account settings", "error")
  } finally {
    showLoadingState(false)
  }
}

// Modify the updateUserSettings function to properly handle the update
async function updateUserSettings(sectionParam) {
  const section =
    typeof sectionParam === "object" ? document.querySelector(".edit-btn.editing")?.dataset.section : sectionParam

  if (!section) {
    console.error("No section specified for update")
    showMessage("Update failed: No section specified", "error")
    return
  }

  try {
    const user = auth.currentUser
    if (!user) {
      throw new Error("User not authenticated")
    }

    console.log("Updating section:", section)
    console.log("Current user:", user.uid)

    validationManager.clearAllErrors()

    // Get reference to user document
    const userDocRef = doc(db, "students", user.uid)

    // Get current data first
    const userDoc = await getDoc(userDocRef)
    const currentData = userDoc.exists() ? userDoc.data() : {}

    // Prepare update object that preserves existing data
    const updateData = { ...currentData }
    updateData.updatedAt = new Date().toISOString()

    // Validate and prepare section data
    switch (section) {
      case "personal":
        const isPersonalValid =
          validationManager.validateField(familyNameInput, ["required", "name"]) &&
          validationManager.validateField(givenNameInput, ["required", "name"]) &&
          validationManager.validateField(middleInitialInput, ["middleInitial"]) &&
          validationManager.validateField(birthDateInput, ["required"]) &&
          validationManager.validateField(sexInput, ["required"])

        if (!isPersonalValid) {
          throw new Error("Please fix the validation errors")
        }

        const birthDate = birthDateInput.value
        const calculatedAge = calculateAge(birthDate)

        updateData.personal = {
          ...(currentData.personal || {}),
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim(),
          age: calculatedAge,
          birthDate: birthDate,
          sex: sexInput.value,
          lastUpdated: new Date().toISOString(),
        }
        break

      case "school":
        const isSchoolValid =
          validationManager.validateField(collegeInput, ["required"]) &&
          validationManager.validateField(programInput, ["required"]) &&
          validationManager.validateField(yearLevelInput, ["required"])

        if (!isSchoolValid) {
          throw new Error("Please fix the validation errors")
        }

        updateData.school = {
          ...(currentData.school || {}),
          id: studentIdInput.value.trim(),
          college: collegeInput.value,
          program: programInput.value,
          yearLevel: yearLevelInput.value,
          lastUpdated: new Date().toISOString(),
        }
        break

      case "account":
        const isEmailValid = validationManager.validateField(emailInput, ["required", "email"])
        if (!isEmailValid) {
          throw new Error("Please fix the validation errors")
        }

        const newPassword = newPasswordInput.value
        const currentPassword = currentPasswordInput.value

        updateData.account = {
          ...(currentData.account || {}),
          email: emailInput.value,
          lastUpdated: new Date().toISOString(),
        }

        if (newPassword) {
          // Clear previous errors
          validationManager.clearError(currentPasswordInput)
          validationManager.clearError(newPasswordInput)
          validationManager.clearError(confirmPasswordInput)
            
          // Validate current password is provided
          if (!currentPassword) {
            validationManager.showError(currentPasswordInput, "Current password is required")
            throw new Error("Current password is required")
          }
            
          // Check if new password and confirm password match
          if (newPassword !== confirmPasswordInput.value) {
            validationManager.showError(confirmPasswordInput, "Passwords do not match")
            throw new Error("Passwords do not match")
          }

          // Check password strength
          const passwordStrength = checkPasswordStrength(newPassword)
          if (!passwordStrength.isValid) {
            validationManager.showError(newPasswordInput, passwordStrength.message, 'new-password-error')
            throw new Error("Password does not meet all requirements")
          }

          try {
            // Reauthenticate user with current password
            try {
              const credential = EmailAuthProvider.credential(user.email, currentPassword);
              await reauthenticateWithCredential(user, credential);
              // Clear any existing error if authentication succeeds
              validationManager.clearError(currentPasswordInput);
            } catch (error) {
              console.error('Authentication error:', error);
              // Show error under current password field
              validationManager.showError(currentPasswordInput, 'Incorrect current password. Please try again.');
              // Scroll to the error message
              currentPasswordInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
              throw new Error('Incorrect current password. Please check your current password and try again.');
            }
              
            // Update password in Firebase Auth
            await updatePassword(user, newPassword)
              
            // Clear password fields after successful update
            currentPasswordInput.value = ''
            newPasswordInput.value = ''
            confirmPasswordInput.value = ''

            // Update password metadata
            updateData.account.passwordMetadata = {
              ...(currentData.account?.passwordMetadata || {}),
              lastChanged: new Date().toISOString(),
              strength: passwordStrength.score,
              status: "active",
            }
          } catch (error) {
            console.error("Password update error:", error)
            throw new Error("Failed to update password: " + error.message)
          }
        }
        

        if (emailInput.value !== user.email) {
          try {
            await user.updateEmail(emailInput.value)
          } catch (error) {
            console.error("Email update error:", error)
            throw new Error("Failed to update email: " + error.message)
          }
        }
        break
    }

    console.log("Updating with data:", updateData)

    // Update the document with set to ensure all data is properly saved
    await setDoc(userDocRef, updateData)
    console.log("Database update successful")

    // Reload the data to ensure everything is in sync
    await loadUserData(user)

    showMessage("Settings updated successfully", "success")
  } catch (error) {
    console.error("Error updating settings:", error)
    showMessage(error.message || "Failed to save changes", "error")
  }
}

// Add a new function to directly update a specific field for testing/fixing
window.updateSpecificField = async (fieldPath, value) => {
  try {
    const user = auth.currentUser
    if (!user) {
      console.error("User not authenticated")
      return false
    }

    console.log(`Attempting to update ${fieldPath} to ${value}`)

    // Create the update object with the nested path
    const updateObj = {}
    updateObj[fieldPath] = value

    const userDocRef = doc(db, "students", user.uid)
    await updateDoc(userDocRef, updateObj)

    // Verify the update
    const updatedDoc = await getDoc(userDocRef)
    const updatedData = updatedDoc.data()

    // Check if the path exists and was updated correctly
    const pathParts = fieldPath.split(".")
    let currentObj = updatedData

    for (const part of pathParts) {
      if (currentObj && currentObj[part] !== undefined) {
        currentObj = currentObj[part]
      } else {
        console.error(`Path ${fieldPath} not found in updated document`)
        return false
      }
    }

    console.log(`Field ${fieldPath} updated to:`, currentObj)
    console.log("Full updated document:", updatedData)

    return currentObj === value
  } catch (error) {
    console.error("Error in direct field update:", error)
    return false
  }
}

// Password strength indicator
if (newPasswordInput) {
  newPasswordInput.addEventListener("input", function () {
    const strength = checkPasswordStrength(this.value)

    if (passwordStrengthIndicator) {
      const strengthText = ["Weak", "Fair", "Good", "Strong", "Very Strong"][strength.score - 1] || ""
      const strengthColor = ["#ff4444", "#ff9800", "#ffc107", "#8bc34a", "#4caf50"][strength.score - 1] || ""

      passwordStrengthIndicator.textContent = strengthText
      passwordStrengthIndicator.style.color = strengthColor
    }

    // Clear previous error if all requirements are met
    if (strength.isValid) {
      validationManager.clearError(newPasswordInput)
    } else {
      // Show specific error message for password requirements
      validationManager.showError(newPasswordInput, strength.message, 'new-password-error')
    }

    if (passwordRules) {
      // Update password rules indicators
      document.getElementById("rule-length").style.color = strength.length ? "#4caf50" : "#ff4444"
      document.getElementById("rule-uppercase").style.color = strength.upper ? "#4caf50" : "#ff4444"
      document.getElementById("rule-lowercase").style.color = strength.lower ? "#4caf50" : "#ff4444"
      document.getElementById("rule-number").style.color = strength.number ? "#4caf50" : "#ff4444"
      document.getElementById("rule-special").style.color = strength.special ? "#4caf50" : "#ff4444"
    }
  })
}

// Password confirmation
if (confirmPasswordInput && newPasswordInput) {
  confirmPasswordInput.addEventListener("input", function () {
    if (this.value !== newPasswordInput.value) {
      validationManager.showError(this, "Passwords do not match", 'confirm-password-error')
    } else {
      validationManager.clearError(this)
    }
  })
}

// Initialize password toggle buttons
function initializePasswordToggles() {
  document.querySelectorAll('.password-toggle').forEach(toggle => {
    // Remove any existing event listeners to prevent duplicates
    const newToggle = toggle.cloneNode(true);
    toggle.parentNode.replaceChild(newToggle, toggle);
    
    // Add click event to toggle password visibility
    newToggle.addEventListener('click', function(e) {
      e.preventDefault();
      
      // Check if account section is in edit mode
      const accountSection = document.querySelector('.edit-btn[data-section="account"]');
      if (accountSection && !accountSection.classList.contains('editing')) {
        return; // Don't toggle if not in edit mode
      }
      
      const targetId = this.getAttribute('data-target');
      const input = document.getElementById(targetId);
      const icon = this.querySelector('i');
      
      if (input && !input.disabled) {
        if (input.type === 'password') {
          input.type = 'text';
          icon.classList.remove('fa-eye-slash');
          icon.classList.add('fa-eye');
        } else {
          input.type = 'password';
          icon.classList.remove('fa-eye');
          icon.classList.add('fa-eye-slash');
        }
      }
    });
  });
}

// Re-initialize toggles when entering edit mode
function setupEditModeListeners() {
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      // Small delay to ensure the DOM has updated
      setTimeout(initializePasswordToggles, 50);
    });
  });
}

// Initialize toggles when the page loads and set up edit mode listeners
document.addEventListener('DOMContentLoaded', () => {
  initializePasswordToggles();
  setupEditModeListeners();
});

// Form submission
const form = document.querySelector("form")
if (form) {
  form.addEventListener("submit", updateUserSettings)
}

// Define the enableSection and disableSection functions
function enableSection(section) {
  switch (section) {
    case "personal":
      // Enable all inputs except age
      familyNameInput?.removeAttribute("disabled")
      givenNameInput?.removeAttribute("disabled")
      middleInitialInput?.removeAttribute("disabled")
      birthDateInput?.removeAttribute("disabled")
      sexInput?.removeAttribute("disabled")

      // Keep age disabled as it's calculated from birth date
      if (ageInput) {
        ageInput.setAttribute("disabled", "")
        ageInput.classList.add("permanent-disabled")
      }
      break

    case "school":
      // Enable all inputs except student ID
      collegeInput?.removeAttribute("disabled")

      // Program and year level will be handled by filterPrograms
      // which will enable them if college is selected
      window.filterPrograms()

      // Keep student ID disabled
      if (studentIdInput) {
        studentIdInput.setAttribute("disabled", "")
        studentIdInput.classList.add("permanent-disabled")
      }
      break

    case "account":
      // Enable all account inputs
      emailInput?.removeAttribute("disabled")
      currentPasswordInput?.removeAttribute("disabled")

      // Show password change fields
      const passwordChangeFields = document.querySelector(".password-change-fields")
      if (passwordChangeFields) {
        passwordChangeFields.style.display = "block"
        newPasswordInput?.removeAttribute("disabled")
        confirmPasswordInput?.removeAttribute("disabled")
      }
      break
  }
}

function disableSection(section) {
  switch (section) {
    case "personal":
      // Disable all personal inputs
      familyNameInput?.setAttribute("disabled", "")
      givenNameInput?.setAttribute("disabled", "")
      middleInitialInput?.setAttribute("disabled", "")
      birthDateInput?.setAttribute("disabled", "")
      sexInput?.setAttribute("disabled", "")
      ageInput?.setAttribute("disabled", "")
      break

    case "school":
      // Disable all school inputs
      studentIdInput?.setAttribute("disabled", "")
      collegeInput?.setAttribute("disabled", "")
      programInput?.setAttribute("disabled", "")
      yearLevelInput?.setAttribute("disabled", "")

      // Ensure student ID has permanent-disabled class
      if (studentIdInput) {
        studentIdInput.classList.add("permanent-disabled")
      }
      break

    case "account":
      // Disable all account inputs
      emailInput?.setAttribute("disabled", "")
      currentPasswordInput?.setAttribute("disabled", "")

      // Hide password change fields
      const passwordChangeFields = document.querySelector(".password-change-fields")
      if (passwordChangeFields) {
        passwordChangeFields.style.display = "none"
      }

      // Disable password fields and clear them
      newPasswordInput?.setAttribute("disabled", "")
      confirmPasswordInput?.setAttribute("disabled", "")

      if (currentPasswordInput) currentPasswordInput.value = ""
      if (newPasswordInput) newPasswordInput.value = ""
      if (confirmPasswordInput) confirmPasswordInput.value = ""
      break
  }
}

// Modify the DOMContentLoaded event listener
document.addEventListener("DOMContentLoaded", () => {
  // Add CSS for disabled states
  const style = document.createElement("style")
  style.textContent = `
    .disabled {
      background-color: #f5f5f5 !important;
      cursor: not-allowed !important;
      opacity: 0.7;
      pointer-events: none;
    }
    .permanent-disabled {
      background-color: #f0f0f0 !important;
      cursor: not-allowed !important;
      opacity: 0.8;
      border-color: #ddd !important;
      pointer-events: none;
    }
  `
  document.head.appendChild(style)

  // Initialize edit and save buttons
  const editButtons = document.querySelectorAll(".edit-btn")
  const saveButtons = document.querySelectorAll(".save-btn")

  // Remove any existing listeners
  editButtons.forEach((button) => {
    const newButton = button.cloneNode(true)
    button.parentNode.replaceChild(newButton, button)
  })

  saveButtons.forEach((button) => {
    const newButton = button.cloneNode(true)
    button.parentNode.replaceChild(newButton, button)
  })

  // Add new event listeners to edit buttons
  document.querySelectorAll(".edit-btn").forEach((button) => {
    button.addEventListener("click", function () {
      const section = this.dataset.section
      const saveButton = document.querySelector(`.save-btn[data-section="${section}"]`)

      // Reset all sections first
      document.querySelectorAll(".edit-btn").forEach((btn) => {
        const otherSection = btn.dataset.section
        if (otherSection !== section) {
          const otherSaveBtn = document.querySelector(`.save-btn[data-section="${otherSection}"]`)
          if (otherSaveBtn) otherSaveBtn.style.display = "none"
          btn.style.display = "flex"
          btn.classList.remove("editing")
          disableSection(otherSection)
        }
      })

      // Toggle current section
      this.style.display = "none"
      if (saveButton) {
        saveButton.style.display = "flex"
        this.classList.add("editing")
        enableSection(section)
      }
    })
  })

  // Add new event listeners to save buttons
  document.querySelectorAll(".save-btn").forEach((button) => {
    button.addEventListener("click", async function () {
      const section = this.dataset.section
      const editButton = document.querySelector(`.edit-btn[data-section="${section}"]`)

      try {
        showLoadingState(true)
        this.disabled = true
        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'

        await updateUserSettings(section)

        this.style.display = "none"
        if (editButton) {
          editButton.style.display = "flex"
          editButton.classList.remove("editing")
        }

        disableSection(section)
      } catch (error) {
        console.error("Error saving changes:", error)
        showMessage(error.message || "Failed to save changes", "error")
      } finally {
        this.disabled = false
        this.innerHTML = '<i class="fas fa-save"></i> Save'
        showLoadingState(false)
      }
    })
  })

  // Mark student ID field as permanent
  if (studentIdInput) {
    const studentIdContainer = studentIdInput.closest(".info-item")
    if (studentIdContainer) {
      studentIdContainer.classList.add("student-id-field")
    }
    studentIdInput.classList.add("permanent-disabled")
    studentIdInput.setAttribute("disabled", "")
  }

  // Mark age field as permanent disabled
  if (ageInput) {
    ageInput.classList.add("permanent-disabled")
    ageInput.setAttribute("disabled", "")
    const ageContainer = ageInput.closest(".info-item")
    if (ageContainer) {
      ageContainer.classList.add("age-field")
      // Add tooltip explaining age is calculated
      const ageTooltip = document.createElement("div")
      ageTooltip.className = "field-tooltip"
      ageTooltip.textContent = "Age is calculated from birth date"
      ageContainer.appendChild(ageTooltip)
    }
  }

  // Get the program and year level selects
  const programSelect = document.getElementById("program")
  const yearSelect = document.getElementById("year-level")

  // Disable program and year level by default
  if (programSelect) {
    programSelect.disabled = true
    programSelect.selectedIndex = 0
  }
  if (yearSelect) {
    yearSelect.disabled = true
    yearSelect.selectedIndex = 0
  }

  // Initialize filterPrograms
  window.filterPrograms()

  // Add event listener for college dropdown
  if (collegeInput) {
    collegeInput.addEventListener("change", window.filterPrograms)
  }

  // Add event listener for birth date to update age automatically
  if (birthDateInput && ageInput) {
    birthDateInput.addEventListener("change", function () {
      if (this.value) {
        const calculatedAge = calculateAge(this.value)
        ageInput.value = calculatedAge
      }
    })
  }
  // Ensure all sections are disabled initially
  ;["personal", "school", "account"].forEach((section) => {
    disableSection(section)
  })

  // Auth state observer
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      loadUserData(user)
    } else {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Setup signout functionality
  const signoutBtn = document.querySelector(".sign-out-button")
  const signoutModal = document.getElementById("signout-modal")
  const confirmSignoutBtn = document.getElementById("confirm-signout")
  const cancelSignoutBtn = document.getElementById("cancel-signout")

  if (signoutBtn && signoutModal) {
    signoutBtn.addEventListener("click", (e) => {
      e.preventDefault()
      signoutModal.style.display = "flex"
    })

    if (confirmSignoutBtn) {
      confirmSignoutBtn.addEventListener("click", async () => {
        try {
          await signOut(auth)
          window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
        } catch (error) {
          console.error("Error signing out:", error)
          showMessage("Failed to sign out", "error")
        }
      })
    }

    if (cancelSignoutBtn) {
      cancelSignoutBtn.addEventListener("click", () => {
        signoutModal.style.display = "none"
      })
    }

    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
    })
  }

  // Initialize password toggle functionality
  document.querySelectorAll(".password-toggle").forEach((button) => {
    button.addEventListener("click", function (e) {
      // Check if account section is in edit mode
      const accountSection = document.querySelector('.edit-btn[data-section="account"]')
      if (!accountSection?.classList.contains("editing")) {
        e.preventDefault()
        return
      }

      const targetId = this.dataset.target
      const input = document.getElementById(targetId)
      const icon = this.querySelector("i")

      if (input.type === "password") {
        input.type = "text"
        icon.classList.remove("fa-eye-slash")
        icon.classList.add("fa-eye")
      } else {
        input.type = "password"
        icon.classList.remove("fa-eye")
        icon.classList.add("fa-eye-slash")
      }
    })
  })
})
