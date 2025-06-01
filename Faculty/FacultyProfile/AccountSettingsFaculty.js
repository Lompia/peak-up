import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { 
  getAuth, 
  onAuthStateChanged, 
  updatePassword, 
  reauthenticateWithCredential, 
  EmailAuthProvider,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js"
import { 
  getFirestore, 
  doc, 
  getDoc, 
  updateDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

// Debug mode
const DEBUG = true

// Utility Functions
function debugLog(...args) {
  if (DEBUG) {
    console.log(...args)
  }
}

function showLoading() {
  const loading = document.createElement('div')
  loading.className = 'loading-overlay'
  loading.innerHTML = `
    <div class="loading-spinner"></div>
    <p>Loading...</p>
  `
  document.body.appendChild(loading)
  return loading
}

function hideLoading(loadingElement) {
  if (loadingElement && loadingElement.parentNode) {
    loadingElement.parentNode.removeChild(loadingElement)
  }
}

// DOM Elements
const profilePicture = document.getElementById('profile-picture')
const uploadPictureBtn = document.getElementById('upload-picture')
const togglePasswordBtn = document.getElementById('toggle-password')
const messageContainer = document.getElementById('message-container')
const messageElement = document.getElementById('message')
const toggleNewPasswordBtn = document.getElementById('toggle-new-password')
const toggleConfirmPasswordBtn = document.getElementById('toggle-confirm-password')
const toggleCurrentPasswordBtn = document.getElementById('toggle-current-password')
const editButtons = document.querySelectorAll('.btn-edit')
const saveButtons = document.querySelectorAll('.btn-save')
const cancelButtons = document.querySelectorAll('.btn-cancel')
const passwordChangeFields = document.getElementById('password-change-fields')
const currentPasswordInput = document.getElementById('current-password')
const newPasswordInput = document.getElementById('new-password')
const confirmPasswordInput = document.getElementById('confirm-password')
const passwordMatchError = document.getElementById('password-match-error')
const strengthMeter = document.querySelector('.strength-meter-fill')
const strengthText = document.querySelector('.strength-label span')
const passwordRequirements = document.querySelectorAll('.requirement-item')
const passwordMatchIndicator = document.querySelector('.password-match')
const modal = document.getElementById('confirmationModal')
const modalTitle = document.getElementById('modalTitle')
const modalBody = document.getElementById('modalBody')
const confirmButton = document.getElementById('confirmButton')
const cancelButton = document.getElementById('cancelButton')
const closeModalBtn = document.querySelector('.btn-close')
const successModal = document.getElementById('successModal')
const errorModal = document.getElementById('errorModal')
const successMessage = document.getElementById('successMessage')
const errorMessage = document.getElementById('errorMessage')

// Form fields - Personal Information
const familyNameInput = document.getElementById('family-name')
const givenNameInput = document.getElementById('given-name')
const middleInitialInput = document.getElementById('middle-initial')
const ageInput = document.getElementById('age')
const birthDateInput = document.getElementById('birth-date')
const sexInput = document.getElementById('sex')

// Form fields - School Information
const facultyIdInput = document.getElementById('faculty-id')
const departmentInput = document.getElementById('department')
const programInput = document.getElementById('program')
const positionInput = document.getElementById('position')

// Form fields - Account Information
const emailInput = document.getElementById('email')
const passwordInput = document.getElementById('password')

// State variables
let currentUser = null
let userData = null
let isUploading = false
let originalProfilePic = ''

// Password strength requirements
const requirements = [
  { regex: /.{8,}/, index: 0, id: 'length' }, // At least 8 characters
  { regex: /[0-9]/, index: 1, id: 'number' }, // Contains a number
  { regex: /[a-z]/, index: 2, id: 'lowercase' }, // Contains a lowercase letter
  { regex: /[A-Z]/, index: 3, id: 'uppercase' }, // Contains an uppercase letter
  { regex: /[^A-Za-z0-9]/, index: 4, id: 'special' } // Contains a special character
]

// Validation Manager for personal/account info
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
        const nameRegex = /^[A-Za-z\s]+$/
        return {
          isValid: nameRegex.test(value),
          message: "Please enter a valid name (letters and spaces only)",
        }
      },
      age: (value) => {
        const age = Number.parseInt(value)
        return {
          isValid: !isNaN(age) && age >= 16 && age <= 100,
          message: "Age must be between 16 and 100 years old",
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
    this.clearError(input)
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
    this.clearError(input)
    const errorElement = document.createElement("div")
    const errorId = customId || `${input.id}-error`
    errorElement.id = errorId
    errorElement.className = "error-message show"
    errorElement.innerHTML = `
      <i class="fas fa-exclamation-circle"></i>
      <span>${message}</span>
    `
    let errorContainer = input.parentElement?.querySelector(".error-container")
    if (!errorContainer) {
      errorContainer = document.createElement("div")
      errorContainer.className = "error-container"
      const inputContainer = input.closest('.password-input-container') || input.parentElement
      inputContainer.parentNode.insertBefore(errorContainer, inputContainer.nextSibling)
    }
    errorContainer.innerHTML = ''
    errorContainer.appendChild(errorElement)
    input.classList.add("error")
    setTimeout(() => {
      input.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 100)
    this.errors.set(input.id, { message, element: errorElement })
    return errorElement
  }
  clearError(input) {
    if (!input) return
    input.classList.remove("error")
    input.style.borderColor = ""
    input.style.backgroundColor = ""
    const inputContainer = input.closest('.password-input-container') || input.parentElement
    const errorContainer = inputContainer?.nextElementSibling?.classList?.contains('error-container') 
      ? inputContainer.nextElementSibling 
      : null
    if (errorContainer) {
      const errorId = `${input.id}-error`
      const errorElement = errorContainer.querySelector(`#${errorId}`)
      if (errorElement) {
        errorContainer.removeChild(errorElement)
      }
      if (errorContainer.children.length === 0) {
        errorContainer.remove()
      }
    }
  }
  clearAllErrors() {
    this.errors.forEach(({ element }) => {
      if (element && element.parentNode) element.parentNode.removeChild(element)
    })
    this.errors.clear()
  }
}

// Set up all event listeners
function setupEventListeners() {
  // Edit buttons
  editButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault()
      const section = button.closest('.settings-section')?.id
      if (section) {
        toggleEditMode(section, button, true)
      }
    })
  })

  // Save buttons
  saveButtons.forEach(button => {
    button.addEventListener('click', async (e) => {
      e.preventDefault()
      const section = button.closest('.settings-section')?.id
      if (section) {
        await saveChanges(section)
      }
    })
  })

  // Cancel buttons
  cancelButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault()
      const section = button.closest('.settings-section')?.id
      if (section) {
        toggleEditMode(section, button, false)
      }
    })
  })
  
  // Profile picture upload
  if (uploadPictureBtn) {
    uploadPictureBtn.addEventListener('click', handleProfilePictureUpload)
  }

  // Toggle password visibility
  if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => togglePasswordVisibility('current'))
  }
  
  if (toggleNewPasswordBtn) {
    toggleNewPasswordBtn.addEventListener('click', () => togglePasswordVisibility('new'))
  }
  
  if (toggleConfirmPasswordBtn) {
    toggleConfirmPasswordBtn.addEventListener('click', () => togglePasswordVisibility('confirm'))
  }
  
  if (toggleCurrentPasswordBtn) {
    toggleCurrentPasswordBtn.addEventListener('click', () => togglePasswordVisibility('current'))
  }
}

// Initialize the page
function initPage() {
  setupEventListeners()
  
  // Add any other initialization code here
  if (currentUser) {
    loadUserData()
  } else {
    // Redirect to login if not authenticated
    window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html'
  }
}

// Call init when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
  debugLog('DOM Content Loaded')
  
  // Add loading overlay
  const loading = showLoading()

  // Check authentication status
  onAuthStateChanged(auth, async (user) => {
    debugLog('Auth State Changed:', user?.email)

    if (user) {
      currentUser = user
      debugLog('Current User:', currentUser.uid, currentUser.email)

      try {
        // Verify if the user is a faculty member
        const userRef = doc(db, 'faculty', user.uid)
        debugLog('Checking faculty document at:', userRef.path)

        const userDoc = await getDoc(userRef)
        debugLog('Faculty document exists:', userDoc.exists())

        if (!userDoc.exists()) {
          debugLog('No faculty document found')
          showMessage('Faculty profile not found. Please contact support.', 'error')
          hideLoading(loading)
          return
        }

        // Load user data
        userData = userDoc.data()
        debugLog('User data loaded:', userData)
        originalProfilePic = userData.profilePicture || ''

        // Initialize modals
        initModals()

        // Populate form fields
        populateFormFields()

        // Set up event listeners
        setupEventListeners()

        // Set up password strength checker
        setupPasswordStrengthChecker()


        hideLoading(loading)
      } catch (error) {
        console.error('Error loading faculty data:', error)
        showMessage('An error occurred while loading your profile. Please try again.', 'error')
        hideLoading(loading)
      }
    } else {
      debugLog('No user logged in, redirecting')
      hideLoading(loading)
      window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html'
    }
  })
})

// Populate form fields with user data
function populateFormFields() {
  if (!userData) return

  // Extract data using optional chaining
  const personal = userData?.personal || {}
  const school = userData?.school || {}
  const account = userData?.account || {}

  debugLog('Populating form fields with:', { personal, school, account })

  // Set profile picture
  if (profilePicture) {
    if (userData.profilePicture) {
      profilePicture.src = userData.profilePicture
      profilePicture.onerror = () => {
        debugLog('Profile picture load error, using default')
        profilePicture.src = getDefaultProfilePic()
      }
    } else {
      profilePicture.src = getDefaultProfilePic()
    }
  }

  // Personal Information
  familyNameInput.value = personal.familyName || ''
  givenNameInput.value = personal.givenName || ''
  middleInitialInput.value = personal.middleInitial || ''
  ageInput.value = personal.age || ''

  // Format birth date for input field (YYYY-MM-DD)
  if (personal.birthDate) {
    try {
      const date = personal.birthDate.toDate ? personal.birthDate.toDate() : new Date(personal.birthDate)
      const formattedDate = date.toISOString().split('T')[0]
      birthDateInput.value = formattedDate
    } catch (error) {
      debugLog('Error formatting birth date:', error)
      birthDateInput.value = ''
    }
  }

  sexInput.value = personal.sex || 'male'

  // School Information - Only faculty ID is needed
  if (facultyIdInput) {
    facultyIdInput.value = school.facultyId || school.id || ''
  }

  // Account Information
  if (emailInput) {
    emailInput.value = currentUser.email || ''
  }
  if (passwordInput) {
    passwordInput.value = '••••••••' // Placeholder for security
  }

  // Set initial field states
  setInitialFieldStates()
  
  debugLog('Form fields populated successfully')
}

// Get default profile picture
function getDefaultProfilePic() {
  return `data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 150 150'%3e%3crect width='150' height='150' fill='%23e0e0e0'/%3e%3ctext x='75' y='75' font-size='20' text-anchor='middle' dominant-baseline='middle' fill='%23858585'%3eProfile%3c/text%3e%3c/svg%3e`
}

// Set initial field states
function setInitialFieldStates() {
  // Set all inputs to disabled by default
  const inputs = document.querySelectorAll('.info-input, .info-select')
  inputs.forEach(input => {
    input.disabled = true
    if (input.id === 'faculty-id' || input.id === 'email' || input.id === 'age') {
      input.classList.add('readonly')
    }
  })

  // Hide all save buttons initially
  saveButtons.forEach(btn => {
    btn.style.display = 'none'
  })
  
  // Hide password change fields initially
  if (passwordChangeFields) {
    passwordChangeFields.style.display = 'none'
  }
}

// Populate programs based on department
function populatePrograms(department) {
  if (!programInput) return
  
  // Clear existing options except the first one
  while (programInput.options.length > 1) {
    programInput.remove(1)
  }
  
  // Add programs based on department
  const programs = getProgramsByDepartment(department)
  programs.forEach(program => {
    const option = document.createElement('option')
    option.value = program.value
    option.textContent = program.label
    programInput.appendChild(option)
  })
}

// Get programs by department
function getProgramsByDepartment(department) {
  const programs = {
    'CEA': [
      { value: 'BSCE', label: 'BSCE' },
      { value: 'BSCpE', label: 'BSCpE' },
      { value: 'BSME', label: 'BSME' },
      { value: 'BSEE', label: 'BSEE' },
      { value: 'BSArch', label: 'BS Architecture' },
      { value: 'BSGE', label: 'BS Geodetic Engineering' },
      { value: 'BSECE', label: 'BS Electronics Engineering' }
    ],
    'CSM': [
      { value: 'BSAM', label: 'BS Applied Mathematics' },
      { value: 'BSAP', label: 'BS Applied Physics' },
      { value: 'BSC', label: 'BS Chemistry' },
      { value: 'BSES', label: 'BS Environmental Science' },
      { value: 'BSFT', label: 'BS Food Technology' }
    ],
    'CITC': [
      { value: 'BSCS', label: 'BS Computer Science' },
      { value: 'BSIT', label: 'BS Information Technology' },
      { value: 'BSIS', label: 'BS Information Systems' },
      { value: 'BSDS', label: 'BS Data Science' },
      { value: 'BMMA', label: 'BS Multimedia Arts' }
    ],
    'CSTE': [
      { value: 'BSED', label: 'BS Education' },
      { value: 'BTLED', label: 'BS Technology and Livelihood Education' },
      { value: 'BTVTEd', label: 'BS Technical-Vocational Teacher Education' },
      { value: 'BPED', label: 'BS Physical Education' }
    ],
    'SHS': [
      { value: 'STEM', label: 'Science, Technology, Engineering, and Mathematics' },
      { value: 'ABM', label: 'Accountancy, Business and Management' },
      { value: 'HUMSS', label: 'Humanities and Social Sciences' },
      { value: 'GAS', label: 'General Academic Strand' },
      { value: 'TVL', label: 'Technical-Vocational-Livelihood' }
    ]
  }
  
  return programs[department] || []
}

// Initialize modals
function initModals() {
  // Close modals when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal()
    } else if (e.target === successModal) {
      closeSuccessModal()
    } else if (e.target === errorModal) {
      closeErrorModal()
    }
  })

  // Close modals with escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal()
      closeSuccessModal()
      closeErrorModal()
    }
  })
}

// Check password strength
function checkPasswordStrength(password) {
  if (!password) {
    return {
      length: false,
      upper: false,
      lower: false,
      number: false,
      special: false,
      score: 0,
      isValid: false
    }
  }

  const criteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password)
  }

  const score = Object.values(criteria).filter(Boolean).length
  const isValid = Object.values(criteria).every(Boolean)

  return {
    ...criteria,
    score,
    isValid
  }
}

// Set up password strength checker
function setupPasswordStrengthChecker() {
  if (!newPasswordInput) return

  newPasswordInput.addEventListener('input', function() {
    const password = this.value
    const strength = checkPasswordStrength(password)
    
    // Update strength meter
    if (strengthMeter) {
      const width = (strength.score / 5) * 100
      strengthMeter.style.width = `${width}%`
      
      // Update strength text and color
      if (strengthText) {
        let text, color
        switch(strength.score) {
          case 0:
          case 1:
            text = 'Very Weak'
            color = '#ff4444'
            break
          case 2:
            text = 'Weak'
            color = '#ffbb33'
            break
          case 3:
            text = 'Moderate'
            color = '#ffbb33'
            break
          case 4:
            text = 'Strong'
            color = '#00C851'
            break
          case 5:
            text = 'Very Strong'
            color = '#00C851'
            break
          default:
            text = ''
            color = 'transparent'
        }
        
        strengthText.textContent = text
        strengthMeter.style.backgroundColor = color
      }
    }
    
    // Update requirement indicators
    if (passwordRequirements) {
      passwordRequirements.forEach(req => {
        const requirement = req.dataset.requirement
        const icon = req.querySelector('i')
        
        if (strength[requirement]) {
          req.classList.add('valid')
          if (icon) {
            icon.className = 'fas fa-check'
            icon.style.color = '#00C851'
          }
        } else {
          req.classList.remove('valid')
          if (icon) {
            icon.className = 'fas fa-times'
            icon.style.color = '#ff4444'
          }
        }
      })
    }
  })

  // Check password match on confirm password input
  if (confirmPasswordInput) {
    confirmPasswordInput.addEventListener('input', function() {
      if (!newPasswordInput) return
      
      const password = newPasswordInput.value
      const confirmPassword = this.value
      
      if (passwordMatchError) {
        if (confirmPassword && password !== confirmPassword) {
          passwordMatchError.textContent = 'Passwords do not match'
          passwordMatchError.style.display = 'block'
        } else {
          passwordMatchError.style.display = 'none'
        }
      }
      
      if (passwordMatchIndicator) {
        if (confirmPassword) {
          if (password === confirmPassword) {
            passwordMatchIndicator.innerHTML = '<i class="fas fa-check" style="color: #00C851"></i> Passwords match'
          } else {
            passwordMatchIndicator.innerHTML = '<i class="fas fa-times" style="color: #ff4444"></i> Passwords do not match'
          }
        } else {
          passwordMatchIndicator.textContent = ''
        }
      }
    })
  }
}

// Save changes for a section
async function saveChanges(section) {
  const loading = showLoading(`Saving ${section} information...`)
  
  try {
    const user = auth.currentUser
    if (!user) {
      throw new Error("User not authenticated")
    }

    // Get reference to user document
    const userDocRef = doc(db, "faculty", user.uid)

    // Get current data first
    const userDoc = await getDoc(userDocRef)
    const currentData = userDoc.exists() ? userDoc.data() : {}

    // Prepare update object that preserves existing data
    const updateData = { ...currentData, updatedAt: new Date().toISOString() }

    // Validate and prepare section data
    switch (section) {
      case 'personal':
        if (!validatePersonalInfo()) {
          throw new Error("Please fix the validation errors")
        }

        updateData.personal = {
          ...(currentData.personal || {}),
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim().toUpperCase(),
          birthDate: birthDateInput.value,
          age: parseInt(ageInput.value) || 0,
          sex: sexInput.value,
          lastUpdated: new Date().toISOString()
        }
        break

      case 'school':
        // No validation needed as all fields are read-only
        // Just update the lastUpdated timestamp
        updateData.school = {
          ...(currentData.school || {}),
          lastUpdated: new Date().toISOString()
        }
        break

      case 'account':
        const isValid = await validateAccountInfo()
        if (!isValid) {
          throw new Error("Please fix the validation errors")
        }

        // Update email if changed
        if (emailInput.value !== currentUser.email) {
          await updateEmail(currentUser, emailInput.value.trim())
          updateData.email = emailInput.value.trim()
        }

        // Update password if changed
        if (newPasswordInput.value) {
          await updatePassword(currentUser, newPasswordInput.value)
        }

        updateData.account = {
          ...(currentData.account || {}),
          lastUpdated: new Date().toISOString()
        }
        break

      default:
        throw new Error('Invalid section')
    }

    // Save to Firestore
    await updateDoc(userDocRef, updateData)

    // Update local data
    userData = { ...userData, ...updateData }

    // Update the UI to show saved state
    await toggleEditMode(section, null, false)
    showMessage(`${section.charAt(0).toUpperCase() + section.slice(1)} information saved successfully`, 'success')
    
  } catch (error) {
    console.error(`Error saving ${section} information:`, error)
    showMessage(`Failed to save ${section} information: ${error.message || 'Please try again.'}`, 'error')
  } finally {
    hideLoading(loading)
  }
}

// Validate personal information
function validatePersonalInfo() {
  let isValid = true
  
  // Clear previous errors
  clearFieldErrors('personal')
  
  // Validate required fields
  if (!familyNameInput.value.trim()) {
    showFieldError('family-name', 'Family name is required')
    isValid = false
  }
  
  if (!givenNameInput.value.trim()) {
    showFieldError('given-name', 'Given name is required')
    isValid = false
  }
  
  if (!birthDateInput.value) {
    showFieldError('birth-date', 'Birth date is required')
    isValid = false
  }
  
  if (!sexInput.value) {
    showFieldError('sex', 'Please select a gender')
    isValid = false
  }
  
  return isValid
}

// Validate school information
function validateSchoolInfo() {
  // No validation needed as all fields are read-only
  return true
}

// Validate account information
async function validateAccountInfo() {
  let isValid = true
  
  // Clear previous errors
  clearFieldErrors('account')
  
  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailInput.value.trim()) {
    showFieldError('email', 'Email is required')
    isValid = false
  } else if (!emailRegex.test(emailInput.value.trim())) {
    showFieldError('email', 'Please enter a valid email address')
    isValid = false
  }
  
  // If password is being changed, validate it
  if (newPasswordInput.value) {
    // Validate password strength
    const strength = checkPasswordStrength(newPasswordInput.value)
    if (!strength.isValid) {
      showFieldError('new-password', 'Password does not meet requirements')
      isValid = false
    }
    
    // Validate password match
    if (newPasswordInput.value !== confirmPasswordInput.value) {
      showFieldError('confirm-password', 'Passwords do not match')
      isValid = false
    }
    
    // Validate current password if changing password
    if (!currentPasswordInput.value) {
      showFieldError('current-password', 'Current password is required to change password')
      isValid = false
    } else {
      try {
        // Reauthenticate user before allowing password change
        const credential = EmailAuthProvider.credential(
          currentUser.email,
          currentPasswordInput.value
        )
        await reauthenticateWithCredential(currentUser, credential)
      } catch (error) {
        showFieldError('current-password', 'Incorrect current password')
        isValid = false
      }
    }
  }
  
  return isValid
}

// Update personal information
async function updatePersonalInfo(userRef) {
  const personalData = {
    'personal.familyName': familyNameInput.value.trim(),
    'personal.givenName': givenNameInput.value.trim(),
    'personal.middleInitial': middleInitialInput.value.trim().toUpperCase(),
    'personal.birthDate': birthDateInput.value,
    'personal.sex': sexInput.value,
    'personal.age': parseInt(ageInput.value) || 0,
    'updatedAt': new Date().toISOString()
  }

  // Update Firestore
  await updateDoc(userRef, {
    personal: updatedPersonal,
  })

  // Update local data
  userData.personal = updatedPersonal

  debugLog("Personal information updated:", updatedPersonal)
}

// Update school information
async function updateSchoolInfo(userRef) {
  const updatedSchool = {
    id: studentIdInput.value,
    college: collegeInput.value,
    department: programInput.value, // Using department for program
    // Year Level field removed as requested
  }

  // Update Firestore
  await updateDoc(userRef, {
    school: updatedSchool,
  })

  // Update local data
  userData.school = updatedSchool

  debugLog("School information updated:", updatedSchool)
}

// Update account information
async function updateAccountInfo() {
  // Check if password was changed
  if (passwordInput.value && passwordInput.value !== "********") {
    try {
      // Update password in Firebase Auth
      await updatePassword(currentUser, passwordInput.value)
      debugLog("Password updated successfully")

      // Reset password field
      passwordInput.value = "********"
    } catch (error) {
      console.error("Error updating password:", error)
      throw new Error("Failed to update password. You may need to re-authenticate.")
    }
  }

  // Note: Email updates require verification and re-authentication
}

// Show message function
function showMessage(message, type = 'success') {
  console.log(`[${type.toUpperCase()}] ${message}`);
  
  // Fallback to console if message elements don't exist
  if (!messageContainer || !messageElement) {
    console.log('Message elements not found in DOM');
    return;
  }

  try {
    // Clear any existing messages
    messageContainer.innerHTML = '';
    
    // Set message content and style based on type
    messageElement.style.backgroundColor = type === "success" ? "#4CAF50" : type === "error" ? "#F44336" : "#2196F3";
    messageElement.style.color = "white";
    messageElement.style.padding = "10px 20px";
    messageElement.style.borderRadius = "4px";
    messageElement.style.marginBottom = "10px";
    messageElement.style.display = "block";
    
    // Append the message element to the container
    messageContainer.appendChild(messageElement);
  } catch (error) {
    console.error('Error showing message:', error);
  }
  messageElement.style.boxShadow = "0 2px 5px rgba(0,0,0,0.2)"
  messageElement.style.display = "flex"
  messageElement.style.alignItems = "center"
  messageElement.style.justifyContent = "space-between"
  
  // Add message text
  const textSpan = document.createElement("span")
  textSpan.textContent = message
  messageElement.appendChild(textSpan)
  
  // Add close button
  const closeButton = document.createElement("button")
  closeButton.innerHTML = "&times;"
  closeButton.style.background = "none"
  closeButton.style.border = "none"
  closeButton.style.color = "white"
  closeButton.style.fontSize = "20px"
  closeButton.style.marginLeft = "10px"
  closeButton.style.cursor = "pointer"
  closeButton.onclick = () => messageElement.remove()
  messageElement.appendChild(closeButton)
  
  // Add to container (only ONCE)
  messageContainer.appendChild(messageElement)
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    if (messageElement.parentNode) {
      messageElement.remove()
    }
  }, 5000)
}

// Show success modal
function showSuccessModal(message) {
  if (!successModal || !successMessage) return
  
  successMessage.textContent = message
  successModal.style.display = 'flex'
  document.body.style.overflow = 'hidden'
  
  // Auto-hide after 3 seconds
  setTimeout(() => {
    closeSuccessModal()
  }, 3000)
}

// Show error modal
function showErrorModal(message) {
  if (!errorModal || !errorMessage) return
  
  errorMessage.textContent = message
  errorModal.style.display = 'flex'
  document.body.style.overflow = 'hidden'
  
  // Auto-hide after 5 seconds
  setTimeout(() => {
    closeErrorModal()
  }, 5000)
}

// Close modal
function closeModal() {
  if (modal) {
    modal.style.display = 'none'
    document.body.style.overflow = 'auto'
  }
}

// Close success modal
function closeSuccessModal() {
  if (successModal) {
    successModal.style.display = 'none'
    document.body.style.overflow = 'auto'
  }
}

// Close error modal
function closeErrorModal() {
  if (errorModal) {
    errorModal.style.display = 'none'
    document.body.style.overflow = 'auto'
  }
}

// Show confirmation dialog
function showConfirmation(message, onConfirm, section = null) {
  if (!modal || !modalBody || !confirmButton) return
  
  modalBody.textContent = message
  
  if (section) {
    confirmButton.setAttribute('data-action', 'saveChanges')
    confirmButton.setAttribute('data-section', section)
  } else {
    confirmButton.setAttribute('data-action', 'signout')
  }
  
  modal.style.display = 'flex'
  document.body.style.overflow = 'hidden'
}

// Toggle password visibility
function togglePasswordVisibility(type) {
  let input, icon
  
  switch(type) {
    case 'current':
      input = currentPasswordInput
      icon = toggleCurrentPasswordBtn?.querySelector('i')
      break
    case 'new':
      input = newPasswordInput
      icon = toggleNewPasswordBtn?.querySelector('i')
      break
    case 'confirm':
      input = confirmPasswordInput
      icon = toggleConfirmPasswordBtn?.querySelector('i')
      break
    default:
      return
  }
  
  if (!input) return
  
  const isPassword = input.type === 'password'
  input.type = isPassword ? 'text' : 'password'
  
  if (icon) {
    if (isPassword) {
      icon.classList.remove('fa-eye')
      icon.classList.add('fa-eye-slash')
    } else {
      icon.classList.remove('fa-eye-slash')
      icon.classList.add('fa-eye')
    }
  }
}

// Toggle edit mode for a section
async function toggleEditMode(section, button, isEditing = true) {
  const sectionElement = document.getElementById(section)
  if (!sectionElement) return
  
  const editBtn = sectionElement.querySelector('.btn-edit')
  const saveBtn = sectionElement.querySelector('.btn-save')
  const cancelBtn = sectionElement.querySelector('.btn-cancel')
  
  if (!editBtn || !saveBtn) return
  
  if (isEditing) {
    // Enter edit mode
    editBtn.style.display = 'none'
    saveBtn.style.display = 'inline-flex'
    if (cancelBtn) cancelBtn.style.display = 'inline-flex'
    
    // Enable inputs based on section
    switch (section) {
      case 'personal':
        // Enable all inputs except age
        familyNameInput?.removeAttribute('disabled')
        givenNameInput?.removeAttribute('disabled')
        middleInitialInput?.removeAttribute('disabled')
        birthDateInput?.removeAttribute('disabled')
        sexInput?.removeAttribute('disabled')
        
        // Keep age disabled as it's calculated from birth date
        if (ageInput) {
          ageInput.disabled = true
          ageInput.classList.add('permanent-disabled')
        }
        break
        
      case 'school':
        // Keep faculty ID disabled as it's read-only
        if (facultyIdInput) {
          facultyIdInput.disabled = true
          facultyIdInput.classList.add('permanent-disabled')
        }
        break
        
      case 'account':
        // Enable all account inputs
        emailInput?.removeAttribute('disabled')
        currentPasswordInput?.removeAttribute('disabled')
        
        // Show password change fields
        if (passwordChangeFields) {
          passwordChangeFields.style.display = 'block'
          newPasswordInput?.removeAttribute('disabled')
          confirmPasswordInput?.removeAttribute('disabled')
        }
        break
    }
    
    // Focus first input
    const firstInput = sectionElement.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled])')
    if (firstInput) firstInput.focus()
  } else {
    // Exit edit mode
    editBtn.style.display = 'inline-flex'
    saveBtn.style.display = 'none'
    if (cancelBtn) cancelBtn.style.display = 'none'
    
    // Disable all inputs in section
    const inputs = sectionElement.querySelectorAll('input, select, textarea')
    inputs.forEach(input => {
      input.disabled = true
      input.classList.remove('is-invalid')
    })
    
    // Clear error messages
    const errorMessages = sectionElement.querySelectorAll('.invalid-feedback')
    errorMessages.forEach(msg => msg.remove())
    
    // Reset form fields to original values
    if (section === 'account') {
      resetPasswordFields()
    } else {
      // Reload the form data
      const form = sectionElement.querySelector('form')
      if (form) form.reset()
      
      // Repopulate form with original data
      if (currentUser) {
        const userDoc = await getDoc(doc(db, 'faculty', currentUser.uid))
        if (userDoc.exists()) {
          const userData = userDoc.data()
          populateFormFields(userData)
        }
      }
    }
  }
}

// Reset password fields
function resetPasswordFields() {
  if (!passwordChangeFields) return
  
  currentPasswordInput.value = ''
  newPasswordInput.value = ''
  confirmPasswordInput.value = ''
  
  if (passwordMatchError) {
    passwordMatchError.textContent = ''
    passwordMatchError.style.display = 'none'
  }
  
  // Reset password strength meter
  resetPasswordRequirements()
  
  // Hide password change fields
  passwordChangeFields.style.display = 'none'
}

// Save changes after confirmation
async function saveConfirmedChanges(section) {
  const loading = showLoading()
  
  try {
    const userRef = doc(db, 'faculty', currentUser.uid)
    const updates = {}
    
    switch(section) {
      case 'personal-info':
        updates.personal = {
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim(),
          birthDate: birthDateInput.value,
          sex: sexInput.value,
          updatedAt: new Date().toISOString()
        }
        break
        
      case 'school-info':
        // Only update the lastUpdated timestamp since all fields are read-only
        updates.school = {
          ...(userData.school || {}), // Preserve existing school data
          updatedAt: new Date().toISOString()
        }
        break
        
      case 'account-settings':
        // Password is updated separately
        if (newPasswordInput.value) {
          try {
            await updatePassword(currentUser, newPasswordInput.value)
            showMessage('Password updated successfully!', 'success')
          } catch (error) {
            console.error('Error updating password:', error)
            showMessage('Failed to update password. Please try again.', 'error')
            return
          }
        }
        break
    }
    
    // Update user data in Firestore
    if (Object.keys(updates).length > 0) {
      await updateDoc(userRef, updates)
      showMessage('Changes saved successfully!', 'success')
    }
    
    // Exit edit mode
    toggleEditMode(section, null, false)
    
  } catch (error) {
    console.error('Error saving changes:', error)
    showMessage('An error occurred while saving your changes. Please try again.', 'error')
  } finally {
    hideLoading(loading)
  }
}

// Clear all error messages for a section
function clearFieldErrors(section) {
  const sectionElement = document.getElementById(section)
  if (!sectionElement) return
  
  // Remove error messages
  const errorMessages = sectionElement.querySelectorAll('.error-message, .invalid-feedback')
  errorMessages.forEach(el => el.remove())
  
  // Remove error classes
  const inputs = sectionElement.querySelectorAll('input, select, textarea')
  inputs.forEach(input => {
    input.classList.remove('is-invalid')
    input.classList.remove('border-danger')
  })
}

// Show field error message
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId)
  if (!field) return
  
  // Remove any existing error message
  const existingError = field.parentNode.querySelector('.error-message')
  if (existingError) {
    existingError.remove()
  }
  
  // Add error class to input
  field.classList.add('is-invalid', 'border-danger')
  
  // Create and append error message
  const errorElement = document.createElement('div')
  errorElement.className = 'error-message text-danger mt-1 small'
  errorElement.textContent = message
  
  // Insert after the input
  const parent = field.parentNode
  if (parent.classList.contains('input-group')) {
    parent.parentNode.insertBefore(errorElement, parent.nextSibling)
  } else {
    parent.insertBefore(errorElement, field.nextSibling)
  }
  
  // Remove error class on input
  const removeError = () => {
    field.classList.remove('is-invalid', 'border-danger')
    const errorMsg = field.parentNode.querySelector('.error-message')
    if (errorMsg) {
      errorMsg.remove()
    }
    field.removeEventListener('input', removeError)
  }
  
  // Remove error when user starts typing
  field.addEventListener('input', removeError, { once: true })
  
  // Focus the field
  field.focus()
}

// Handle profile picture upload
async function handleProfilePictureUpload() {
  if (isUploading) return
  
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.capture = 'environment' // Prefer device camera on mobile
  
  input.onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    // Check file type
    if (!file.type.match('image.*')) {
      showMessage('Please select a valid image file', 'error')
      return
    }
    
    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showMessage('Image size should be less than 5MB', 'error')
      return
    }
    
    try {
      isUploading = true
      const loading = showLoading('Uploading profile picture...')
      
      // Create a reference to the file in Firebase Storage
      const fileExt = file.name.split('.').pop()
      const fileName = `profile_${currentUser.uid}_${Date.now()}.${fileExt}`
      const fileRef = storageRef(storage, `profile_pictures/${fileName}`)
      
      // Upload the file with metadata
      const metadata = {
        contentType: file.type,
        customMetadata: {
          uploadedBy: currentUser.uid,
          uploadedAt: new Date().toISOString()
        }
      }
      
      // Upload the file
      const snapshot = await uploadBytes(fileRef, file, metadata)
      const downloadURL = await getDownloadURL(snapshot.ref)
      const cacheBustedURL = `${downloadURL}?t=${Date.now()}`
      
      // Update user's profile picture in Firestore and Auth
      const userRef = doc(db, 'faculty', currentUser.uid)
      await updateDoc(userRef, {
        profilePicture: cacheBustedURL,
        updatedAt: new Date().toISOString()
      })
      
      // Update the profile picture in the UI
      profilePicture.src = cacheBustedURL
      profilePicture.crossOrigin = 'anonymous'
      userData.profilePicture = cacheBustedURL
      
      // Delete the old profile picture if it's not the default one
      if (originalProfilePic && !originalProfilePic.includes('default-avatar') && !originalProfilePic.startsWith('data:')) {
        try {
          const oldImageRef = storageRef(storage, originalProfilePic)
          await deleteObject(oldImageRef)
        } catch (error) {
          console.warn('Could not delete old profile picture:', error)
        }
      }
      
      originalProfilePic = cacheBustedURL
      
      showMessage('Profile picture updated successfully!', 'success')
      
    } catch (error) {
      console.error('Error uploading profile picture:', error)
      showMessage('Failed to upload profile picture. Please try again.', 'error')
    } finally {
      isUploading = false
      hideLoading(loading)
    }
  }
  
  input.click()
}

// Sign out function
function signOut() {
  auth.signOut().then(() => {
    window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html'
  }).catch(error => {
    console.error('Error signing out:', error)
    showMessage('Failed to sign out. Please try again.', 'error')
  })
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
      // Keep faculty ID disabled as it's read-only
      if (facultyIdInput) {
        facultyIdInput.setAttribute("disabled", "")
        facultyIdInput.classList.add("permanent-disabled")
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
      // Keep faculty ID disabled
      if (facultyIdInput) {
        facultyIdInput.setAttribute("disabled", "")
        facultyIdInput.classList.add("permanent-disabled")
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

// Add event listeners when the DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  // Add event listeners to edit buttons
  document.querySelectorAll(".btn-edit").forEach((button) => {
    button.addEventListener("click", function () {
      const section = this.dataset.section
      const saveButton = document.querySelector(`.btn-save[data-section="${section}"]`)

      // Reset all sections first
      document.querySelectorAll(".btn-edit").forEach((btn) => {
        const otherSection = btn.dataset.section
        if (otherSection !== section) {
          const otherSaveBtn = document.querySelector(`.btn-save[data-section="${otherSection}"]`)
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

  // Add event listeners to save buttons
  document.querySelectorAll(".btn-save").forEach((button) => {
    button.addEventListener("click", async function () {
      const section = this.dataset.section
      const editButton = document.querySelector(`.btn-edit[data-section="${section}"]`)

      try {
        this.disabled = true
        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'

        await saveChanges(section)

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
      }
    })
  })

  // Mark faculty ID field as permanent
  if (facultyIdInput) {
    const facultyIdContainer = facultyIdInput.closest(".info-item")
    if (facultyIdContainer) {
      facultyIdContainer.classList.add("faculty-id-field")
    }
    facultyIdInput.classList.add("permanent-disabled")
    facultyIdInput.setAttribute("disabled", "")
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
})

// Add this function to reset password requirements UI
function resetPasswordRequirements() {
  document.querySelectorAll('.requirement-item').forEach(item => {
    item.classList.remove('valid');
    const icon = item.querySelector('.requirement-icon');
    if (icon) {
      icon.className = 'fas fa-check requirement-icon';
      icon.style.color = '';
    }
  });
}
