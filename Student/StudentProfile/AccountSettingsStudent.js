import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import {
  getAuth,
  onAuthStateChanged,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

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

// Improved error handling functions
function showError(input, message) {
  // Create error message element if it doesn't exist
  let errorDiv = input.parentElement.querySelector(".error-message")
  if (!errorDiv) {
    errorDiv = document.createElement("div")
    errorDiv.className = "error-message"
    errorDiv.style.color = "red"
    errorDiv.style.fontSize = "0.8rem"
    errorDiv.style.marginTop = "4px"
    input.parentElement.appendChild(errorDiv)
  }

  errorDiv.textContent = message
  errorDiv.style.display = "block"
  input.classList.add("error")
  input.style.borderColor = "red"

  // Scroll to the error
  input.scrollIntoView({ behavior: "smooth", block: "center" })
}

function clearError(input) {
  const errorDiv = input.parentElement.querySelector(".error-message")
  if (errorDiv) {
    errorDiv.style.display = "none"
  }
  input.classList.remove("error")
  input.style.borderColor = ""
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

  return {
    ...criteria,
    score,
    isValid,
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
      if (ageInput) {
        ageInput.value = userData.personal?.age || ""
      }
      if (birthDateInput) {
        birthDateInput.value = userData.personal?.birthDate || ""

        // Calculate and update age if birth date is available
        if (userData.personal?.birthDate) {
          const today = new Date()
          const birthDate = new Date(userData.personal.birthDate)
          let age = today.getFullYear() - birthDate.getFullYear()
          const monthDiff = today.getMonth() - birthDate.getMonth()

          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--
          }

          if (ageInput) {
            ageInput.value = age
          }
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

// Add this function to initialize the save buttons
function initializeSaveButtons() {
  const editButtons = document.querySelectorAll(".edit-btn")
  const saveButtons = document.querySelectorAll(".save-btn")

  editButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const section = this.dataset.section
      const saveButton = document.querySelector(`.save-btn[data-section="${section}"]`)

      // Show save button and hide edit button
      this.style.display = "none"
      saveButton.style.display = "flex"

      // Enable inputs in this section
      enableSection(section)
    })
  })

  saveButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const section = this.dataset.section
      updateUserSettings(section)
    })
  })
}

// Modify the updateUserSettings function to accept a section parameter
async function updateUserSettings(sectionParam) {
  // If called from a form submit event, prevent default and get section from editing button
  let section
  if (typeof sectionParam === "object" && sectionParam.preventDefault) {
    sectionParam.preventDefault()
    const editingSection = document.querySelector(".edit-btn.editing")
    if (!editingSection) return
    section = editingSection.dataset.section
  } else {
    // Called directly with section name
    section = sectionParam
  }

  try {
    const user = auth.currentUser
    if (!user) throw new Error("Not authenticated")

    const updatedData = {}
    let hasValidationErrors = false

    // Function to validate required fields
    const validateField = (input, fieldName) => {
      if (!input.value.trim()) {
        showError(input, `${fieldName} is required`)
        hasValidationErrors = true
        return false
      }
      clearError(input)
      return true
    }

    // Show loading state
    showLoadingState(true)

    // Get the save button for this section
    const saveButton = document.querySelector(`.save-btn[data-section="${section}"]`)
    const originalSaveButtonHTML = saveButton.innerHTML
    saveButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'
    saveButton.disabled = true

    // Validate fields based on section
    switch (section) {
      case "personal":
        // Validate required personal fields
        validateField(familyNameInput, "Family Name")
        validateField(givenNameInput, "Given Name")
        validateField(birthDateInput, "Birth Date")
        validateField(sexInput, "Sex")

        if (hasValidationErrors) {
          saveButton.innerHTML = originalSaveButtonHTML
          saveButton.disabled = false
          showLoadingState(false)
          return
        }

        updatedData.personal = {
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim(),
          age: Number.parseInt(ageInput.value) || null,
          birthDate: birthDateInput.value,
          sex: sexInput.value,
          lastUpdated: new Date().toISOString(),
        }
        break

      case "school":
        // Validate required school fields
        validateField(studentIdInput, "Student ID")
        validateField(collegeInput, "College")
        validateField(programInput, "Program")
        validateField(yearLevelInput, "Year Level")

        if (hasValidationErrors) {
          saveButton.innerHTML = originalSaveButtonHTML
          saveButton.disabled = false
          showLoadingState(false)
          return
        }

        updatedData.school = {
          id: studentIdInput.value.trim(),
          college: collegeInput.value,
          program: programInput.value,
          yearLevel: yearLevelInput.value,
          lastUpdated: new Date().toISOString(),
        }
        break

      case "account":
        // Validate email
        if (!validateField(emailInput, "Email")) {
          saveButton.innerHTML = originalSaveButtonHTML
          saveButton.disabled = false
          showLoadingState(false)
          return
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(emailInput.value.trim())) {
          showError(emailInput, "Please enter a valid email address")
          saveButton.innerHTML = originalSaveButtonHTML
          saveButton.disabled = false
          showLoadingState(false)
          return
        }

        const newPassword = newPasswordInput.value
        const currentPassword = currentPasswordInput.value

        if (newPassword) {
          // Validate current password if changing password
          if (!validateField(currentPasswordInput, "Current Password")) {
            saveButton.innerHTML = originalSaveButtonHTML
            saveButton.disabled = false
            showLoadingState(false)
            return
          }

          // Verify password strength
          const strength = checkPasswordStrength(newPassword)
          if (!strength.isValid) {
            showError(newPasswordInput, "Password does not meet requirements")
            saveButton.innerHTML = originalSaveButtonHTML
            saveButton.disabled = false
            showLoadingState(false)
            return
          }

          // Verify passwords match
          if (newPassword !== confirmPasswordInput.value) {
            showError(confirmPasswordInput, "Passwords do not match")
            saveButton.innerHTML = originalSaveButtonHTML
            saveButton.disabled = false
            showLoadingState(false)
            return
          }

          // Reauthenticate before password change
          try {
            const credential = EmailAuthProvider.credential(user.email, currentPassword)
            await reauthenticateWithCredential(user, credential)
          } catch (error) {
            showError(currentPasswordInput, "Current password is incorrect")
            saveButton.innerHTML = originalSaveButtonHTML
            saveButton.disabled = false
            showLoadingState(false)
            return
          }

          // Update password in Firebase Auth
          try {
            await updatePassword(user, newPassword)
          } catch (error) {
            console.error("Error updating password:", error)
            showMessage("Failed to update password. Please try again.", "error")
            saveButton.innerHTML = originalSaveButtonHTML
            saveButton.disabled = false
            showLoadingState(false)
            return
          }

          // Update password metadata
          updatedData.account = {
            passwordLastChanged: new Date().toISOString(),
            passwordStrength: strength.score,
          }
        }

        // Update email if it's been changed
        if (emailInput.value.trim() !== user.email) {
          updatedData.account = {
            ...updatedData.account,
            email: emailInput.value.trim(),
          }
        }
        break
    }

    // Update Firestore if there are changes
    if (Object.keys(updatedData).length > 0) {
      const userDocRef = doc(db, "students", user.uid)

      try {
        console.log(`Updating ${section} in Firestore:`, updatedData)

        // Update the document
        await updateDoc(userDocRef, updatedData)

        // Verify the update was successful by fetching the document
        const updatedDoc = await getDoc(userDocRef)
        if (!updatedDoc.exists()) {
          throw new Error("Failed to verify update")
        }

        console.log(`${section} information updated successfully`)
        showMessage(`${section.charAt(0).toUpperCase() + section.slice(1)} information updated successfully`, "success")

        // Clear password fields if in account section
        if (section === "account") {
          currentPasswordInput.value = ""
          newPasswordInput.value = ""
          confirmPasswordInput.value = ""
          document.querySelector(".password-change-fields").style.display = "none"
        }

        // Reset UI
        const editButton = document.querySelector(`.edit-btn[data-section="${section}"]`)
        saveButton.style.display = "none"
        editButton.style.display = "flex"

        // Disable the section after successful update
        disableSection(section)

        // Refresh user data to show updated values
        loadUserData(user)
      } catch (error) {
        console.error(`Error updating ${section} information:`, error)
        showMessage(`Failed to update ${section} information: ${error.message}`, "error")
      }
    } else {
      // No changes were made
      const editButton = document.querySelector(`.edit-btn[data-section="${section}"]`)
      saveButton.style.display = "none"
      editButton.style.display = "flex"
      disableSection(section)
      showMessage("No changes were made", "success")
    }
  } catch (error) {
    console.error("Error updating settings:", error)
    showMessage(`Failed to update information: ${error.message}`, "error")
  } finally {
    // Reset save button
    const saveButton = document.querySelector(`.save-btn[data-section="${section}"]`)
    if (saveButton) {
      saveButton.innerHTML = '<i class="fas fa-save"></i> Save'
      saveButton.disabled = false
    }
    showLoadingState(false)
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
      const strengthColor = ["red", "orange", "yellow", "lightgreen", "green"][strength.score - 1] || ""

      passwordStrengthIndicator.textContent = strengthText
      passwordStrengthIndicator.style.color = strengthColor
    }

    if (passwordRules) {
      // Update password rules indicators
      document.getElementById("rule-length").style.color = strength.length ? "green" : "red"
      document.getElementById("rule-uppercase").style.color = strength.upper ? "green" : "red"
      document.getElementById("rule-lowercase").style.color = strength.lower ? "green" : "red"
      document.getElementById("rule-number").style.color = strength.number ? "green" : "red"
      document.getElementById("rule-special").style.color = strength.special ? "green" : "red"
    }
  })
}

// Password confirmation
if (confirmPasswordInput && newPasswordInput) {
  confirmPasswordInput.addEventListener("input", function () {
    if (this.value !== newPasswordInput.value) {
      showError(this, "Passwords do not match")
    } else {
      clearError(this)
    }
  })
}

// Form submission
const form = document.querySelector("form")
if (form) {
  form.addEventListener("submit", updateUserSettings)
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  // Initialize save buttons
  initializeSaveButtons()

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

  // Setup edit buttons functionality
  const editButtons = document.querySelectorAll(".edit-btn")
  editButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const section = this.dataset.section
      const wasEditing = this.classList.contains("editing")

      // Reset all sections first
      editButtons.forEach((btn) => {
        const otherSection = btn.dataset.section
        btn.classList.remove("editing")
        btn.innerHTML = '<i class="fas fa-edit"></i> Edit'
        disableSection(otherSection)
      })

      // Toggle current section
      if (!wasEditing) {
        this.classList.add("editing")
        this.innerHTML = '<i class="fas fa-save"></i> Save'
        enableSection(section)
      }
    })
  })

  // Function to disable a section's inputs
  function disableSection(section) {
    switch (section) {
      case "personal":
        familyNameInput?.setAttribute("disabled", "")
        givenNameInput?.setAttribute("disabled", "")
        middleInitialInput?.setAttribute("disabled", "")
        birthDateInput?.setAttribute("disabled", "")
        sexInput?.setAttribute("disabled", "")
        break
      case "school":
        studentIdInput?.setAttribute("disabled", "")
        collegeInput?.setAttribute("disabled", "")
        programInput?.setAttribute("disabled", "")
        yearLevelInput?.setAttribute("disabled", "")
        break
      case "account":
        emailInput?.setAttribute("disabled", "")
        currentPasswordInput?.setAttribute("disabled", "")
        document.querySelector(".password-change-fields").style.display = "none"
        newPasswordInput?.setAttribute("disabled", "")
        confirmPasswordInput?.setAttribute("disabled", "")
        // Clear all password fields when disabling
        currentPasswordInput.value = ""
        newPasswordInput.value = ""
        confirmPasswordInput.value = ""
        break
    }
  }

  // Function to enable a section's inputs
  function enableSection(section) {
    switch (section) {
      case "personal":
        familyNameInput?.removeAttribute("disabled")
        givenNameInput?.removeAttribute("disabled")
        middleInitialInput?.removeAttribute("disabled")
        birthDateInput?.removeAttribute("disabled")
        sexInput?.removeAttribute("disabled")
        break
      case "school":
        studentIdInput?.removeAttribute("disabled")
        collegeInput?.removeAttribute("disabled")
        // Program and year level will be handled by filterPrograms
        window.filterPrograms()
        break
      case "account":
        emailInput?.removeAttribute("disabled")
        currentPasswordInput?.removeAttribute("disabled")
        document.querySelector(".password-change-fields").style.display = "block"
        newPasswordInput?.removeAttribute("disabled")
        confirmPasswordInput?.removeAttribute("disabled")
        break
    }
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
