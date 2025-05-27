// Firebase configuration object
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
let auth;
let db;
let currentUser = null;

// DOM Elements
const editButtons = document.querySelectorAll('.edit-btn');
const saveButtons = document.querySelectorAll('.save-btn');
const cancelButtons = document.querySelectorAll('.cancel-btn');
const formInputs = document.querySelectorAll('.info-input');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirm-password');
const passwordToggle = document.querySelector('.password-toggle');
const passwordRules = document.getElementById('password-rules');
const passwordStrength = document.getElementById('password-strength');
const authModal = document.getElementById('auth-modal');
const reauthForm = document.getElementById('reauth-form');
const reauthPassword = document.getElementById('reauth-password');
const reauthError = document.getElementById('reauth-error');

// Toggle password visibility
window.togglePasswordVisibility = function(inputId, toggleButton) {
  const input = document.getElementById(inputId);
  const icon = toggleButton.querySelector('i');
  
  if (input && icon) {
    if (input.type === 'password') {
      input.type = 'text';
      icon.classList.replace('fa-eye-slash', 'fa-eye');
    } else {
      input.type = 'password';
      icon.classList.replace('fa-eye', 'fa-eye-slash');
    }
  }
};

// Show error message
function showError(input, message) {
  if (!input) return;
  
  const errorElement = input.nextElementSibling;
  if (errorElement && errorElement.classList.contains('error-message')) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';
  }
  
  input.classList.add('error');
}

// Clear error message
function clearError(input) {
  if (!input) return;
  
  const errorElement = input.nextElementSibling;
  if (errorElement && errorElement.classList.contains('error-message')) {
    errorElement.style.display = 'none';
  }
  
  input.classList.remove('error');
}

// Check password strength
function checkPasswordStrength(password) {
  if (!password) return {
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false,
    score: 0,
    isValid: false,
    feedback: 'Password is required.'
  };
  
  const strength = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password)
  };
  
  const score = Object.values(strength).filter(Boolean).length;
  const strengthText = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][Math.min(4, score)];
  const strengthColor = ['#dc3545', '#ffc107', '#28a745', '#20c997', '#198754'][Math.min(4, score)];
  
  return {
    ...strength,
    score,
    strengthText,
    strengthColor,
    isValid: score >= 3 // At least 3 out of 5 rules must pass
  };
}

// Toggle edit mode
function toggleEditMode(section, isEditing) {
  const inputs = section.querySelectorAll('input, textarea, select');
  const editBtn = section.querySelector('.edit-btn');
  const saveBtn = section.querySelector('.save-btn');
  const cancelBtn = section.querySelector('.cancel-btn');
  
  inputs.forEach(input => {
    input.disabled = !isEditing;
    if (isEditing) {
      input.classList.add('editing');
    } else {
      input.classList.remove('editing');
    }
  });
  
  if (editBtn) editBtn.style.display = isEditing ? 'none' : 'flex';
  if (saveBtn) saveBtn.style.display = isEditing ? 'flex' : 'none';
  if (cancelBtn) cancelBtn.style.display = isEditing ? 'flex' : 'none';
  
  // Special handling for password section
  if (section.id === 'account-section') {
    const passwordFields = section.querySelector('.password-fields');
    if (passwordFields) {
      passwordFields.style.display = isEditing ? 'block' : 'none';
    }
  }
}
  
// Validate form section
function validateSection(section) {
  let isValid = true;
  const inputs = section.querySelectorAll('input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])');
  
  inputs.forEach(input => {
    clearError(input);
    
    // Skip validation for empty password fields if they're not required
    if (input.type === 'password' && !input.value && !input.required) {
      return;
    }
    
    if (input.required && !input.value.trim()) {
      showError(input, 'This field is required');
      isValid = false;
    } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
      showError(input, 'Please enter a valid email address');
      isValid = false;
    } else if (input.id === 'confirm-password' && input.value !== passwordInput.value) {
      showError(input, 'Passwords do not match');
      isValid = false;
    }
  });
  
  return isValid;
}

// Save section data
async function saveSection(section) {
  if (!validateSection(section)) {
    return false;
  }
  
  const sectionId = section.id;
  const data = {};
  const inputs = section.querySelectorAll('input:not([type="hidden"]):not([type="password"]), textarea, select');
  
  // Collect form data
  inputs.forEach(input => {
    if (input.type === 'checkbox') {
      data[input.name] = input.checked;
    } else {
      data[input.name] = input.value.trim();
    }
  });
  
  // Handle password update if in account section
  if (sectionId === 'account-section' && passwordInput && passwordInput.value) {
    try {
      await currentUser.updatePassword(passwordInput.value);
      showNotification('Password updated successfully', 'success');
    } catch (error) {
      console.error('Error updating password:', error);
      showNotification('Failed to update password. ' + error.message, 'error');
      return false;
    }
  }
  
  // Update user profile in Firestore
  try {
    await db.collection('vendors').doc(currentUser.uid).update(data);
    toggleEditMode(section, false);
    showNotification('Profile updated successfully', 'success');
    return true;
  } catch (error) {
    console.error('Error updating profile:', error);
    showNotification('Failed to update profile. Please try again.', 'error');
    return false;
  }
}

// Show notification
function showNotification(message, type = 'info') {
  // Create notification element if it doesn't exist
  let notification = document.querySelector('.notification');
  if (!notification) {
    notification = document.createElement('div');
    notification.className = `notification ${type}`;
    document.body.appendChild(notification);
  }
  
  notification.textContent = message;
  notification.className = `notification ${type} show`;
  
  // Remove notification after 5 seconds
  setTimeout(() => {
    notification.classList.remove('show');
  }, 5000);
}

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
  // Initialize Firebase
  try {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    console.log('Firebase initialized successfully');
  } catch (error) {
    console.error('Error initializing Firebase:', error);
    return;
  }

  // Check authentication state
  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      window.location.href = "../VendorLogin/VendorLogin.html";
      return;
    }

    currentUser = user;
    
    try {
      // Load vendor data
      const vendorDoc = await db.collection('vendors').doc(user.uid).get();
      if (vendorDoc.exists) {
        const vendorData = vendorDoc.data();
        
        // Populate form fields with vendor data
        const form = document.getElementById('vendorEditForm');
        if (form) {
          Object.keys(vendorData).forEach(key => {
            const input = form.querySelector(`[name="${key}"]`);
            if (input) {
              input.value = vendorData[key] || '';
            }
          });
        }
      }
      
      // Set up event listeners for edit/save/cancel buttons
      document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const section = e.target.closest('.settings-section');
          if (section) {
            toggleEditMode(section, true);
          }
        });
      });
      
      document.querySelectorAll('.save-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const section = e.target.closest('.settings-section');
          if (section) {
            await saveSection(section);
          }
        });
      });
      
      document.querySelectorAll('.cancel-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const section = e.target.closest('.settings-section');
          if (section) {
            toggleEditMode(section, false);
          }
        });
      });
      
      // Password strength indicator
      if (passwordInput) {
        passwordInput.addEventListener('input', function() {
          const { strengthText, strengthColor } = checkPasswordStrength(this.value);
          if (passwordStrength) {
            passwordStrength.textContent = `Strength: ${strengthText}`;
            passwordStrength.style.color = strengthColor;
          }
        });
      }
      
      // Confirm password validation
      if (confirmPasswordInput && passwordInput) {
        confirmPasswordInput.addEventListener('input', function() {
          if (this.value && passwordInput.value) {
            if (this.value !== passwordInput.value) {
              showError(this, 'Passwords do not match');
            } else {
              clearError(this);
            }
          } else {
            clearError(this);
          }
        });
      }
      
      // Re-authentication form submission
      if (reauthForm) {
        reauthForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const password = reauthPassword.value.trim();
          
          try {
            const credential = firebase.auth.EmailAuthProvider.credential(
              currentUser.email,
              password
            );
            
            await currentUser.reauthenticateWithCredential(credential);
            authModal.style.display = 'none';
            reauthForm.reset();
            reauthError.style.display = 'none';
            
            // Enable the form for editing
            document.querySelectorAll('.settings-section').forEach(section => {
              toggleEditMode(section, true);
            });
            
          } catch (error) {
            console.error('Re-authentication failed:', error);
            reauthError.textContent = 'Incorrect password. Please try again.';
            reauthError.style.display = 'block';
          }
        });
      }
      
      // Show re-authentication modal when trying to edit sensitive sections
      document.querySelectorAll('.settings-section').forEach(section => {
        const editBtn = section.querySelector('.edit-btn');
        if (editBtn) {
          editBtn.addEventListener('click', () => {
            // Only require re-auth for sensitive sections like account settings
            if (section.id === 'account-section' && authModal) {
              authModal.style.display = 'flex';
              reauthPassword.focus();
            }
          });
        }
      });
      
    } catch (error) {
      console.error('Error initializing page:', error);
      showNotification('Error loading page. Please refresh and try again.', 'error');
    }
  });
  
  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === authModal) {
      authModal.style.display = 'none';
      reauthForm.reset();
      reauthError.style.display = 'none';
    }
  });
});

// Save section data to Firestore
async function saveSection(section) {
  const saveButton = section.querySelector('.save-btn');
  const editButton = section.querySelector('.edit-btn');
  const inputs = section.querySelectorAll('input, select, textarea');
  
  try {
    // Show loading state
    if (saveButton) {
      saveButton.disabled = true;
      saveButton.innerHTML = '<span class="loading-spinner"></span> Saving...';
    }
    
    // Collect form data
    const formData = {};
    inputs.forEach(input => {
      if (input.name) {
        formData[input.name] = input.value;
      }
    });
    
    // Update Firestore
    await db.collection('vendors').doc(currentUser.uid).update(formData);
    
    // Show success message
    showNotification('Changes saved successfully!', 'success');
    
    // Toggle back to view mode
    toggleEditMode(section, false);
    
  } catch (error) {
    console.error('Error saving section:', error);
    showNotification('Failed to save changes. Please try again.', 'error');
    
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = 'Save';
    }
  }
}

// Toggle edit mode for a section
function toggleEditMode(section, isEdit) {
  const inputs = section.querySelectorAll('input, select, textarea');
  const editButton = section.querySelector('.edit-btn');
  const saveButton = section.querySelector('.save-btn');
  const cancelButton = section.querySelector('.cancel-btn');
  
  inputs.forEach(input => {
    input.disabled = !isEdit;
  });
  
  if (editButton) editButton.style.display = isEdit ? 'none' : 'inline-block';
  if (saveButton) saveButton.style.display = isEdit ? 'inline-block' : 'none';
  if (cancelButton) cancelButton.style.display = isEdit ? 'inline-block' : 'none';
  
  // Focus first input when entering edit mode
  if (isEdit && inputs.length > 0) {
    inputs[0].focus();
  }
}

// Show notification message
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Auto-remove after 5 seconds
  setTimeout(() => {
    notification.classList.add('fade-out');
    setTimeout(() => notification.remove(), 300);
  }, 5000);
}

// Initialize password visibility toggles
document.querySelectorAll('.password-toggle').forEach(toggle => {
  toggle.addEventListener('click', (e) => {
    const input = e.target.previousElementSibling;
    const type = input.type === 'password' ? 'text' : 'password';
    input.type = type;
    e.target.classList.toggle('fa-eye');
    e.target.classList.toggle('fa-eye-slash');
  });
});

// Handle form submission
document.getElementById('vendorEditForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  // Find the first visible save button and click it
  const activeSaveButton = document.querySelector('.save-btn[style*="display: inline"]');
  if (activeSaveButton) {
    activeSaveButton.click();
  }
});

// Initialize tooltips
const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
tooltipTriggerList.map(function (tooltipTriggerEl) {
  return new bootstrap.Tooltip(tooltipTriggerEl);
});