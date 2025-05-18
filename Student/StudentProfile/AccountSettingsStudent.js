import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
    getAuth, 
    onAuthStateChanged,
    signOut,
    updatePassword,
    EmailAuthProvider,
    reauthenticateWithCredential
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    getDoc,
    updateDoc 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.appspot.com",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loadingIndicator = document.getElementById('loading-indicator');
const errorContainer = document.getElementById('error-container');
const contentContainer = document.querySelector('.content-container');

// Form elements
const emailInput = document.getElementById('email');
const currentPasswordInput = document.getElementById('current-password');
const newPasswordInput = document.getElementById('new-password');
const confirmPasswordInput = document.getElementById('confirm-password');
const saveButton = document.getElementById('save-changes');
const passwordStrengthIndicator = document.getElementById('password-strength');
const passwordRules = document.getElementById('password-rules');

// Personal Information Fields
const familyNameInput = document.getElementById('family-name');
const givenNameInput = document.getElementById('given-name');
const middleInitialInput = document.getElementById('middle-initial');
const ageInput = document.getElementById('age');
const birthDateInput = document.getElementById('birth-date');
const sexInput = document.getElementById('sex');

// School Information Fields
const studentIdInput = document.getElementById('student-id');
const collegeInput = document.getElementById('college');
const programInput = document.getElementById('program');
const yearLevelInput = document.getElementById('year-level');

function showLoadingState(isLoading) {
    if (loadingIndicator) {
        loadingIndicator.style.display = isLoading ? 'block' : 'none';
    }
    if (contentContainer) {
        contentContainer.style.display = isLoading ? 'none' : 'block';
    }
}

function showMessage(message, type = 'success') {
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}-message`;
    messageDiv.innerHTML = `
        <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(messageDiv);

    setTimeout(() => {
        messageDiv.classList.add('fade-out');
        setTimeout(() => messageDiv.remove(), 500);
    }, 3000);
}

function showError(input, message) {
    const errorDiv = input.parentElement.querySelector('.error-message');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    }
    input.classList.add('error');
}

function clearError(input) {
    const errorDiv = input.parentElement.querySelector('.error-message');
    if (errorDiv) {
        errorDiv.style.display = 'none';
    }
    input.classList.remove('error');
}

function checkPasswordStrength(password) {
    if (!password) return {
        length: false,
        upper: false,
        lower: false,
        number: false,
        special: false,
        score: 0,
        isValid: false
    };

    const criteria = {
        length: password.length >= 8,
        upper: /[A-Z]/.test(password),
        lower: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password)
    };

    const score = Object.values(criteria).filter(Boolean).length;
    const isValid = Object.values(criteria).every(Boolean);

    return {
        ...criteria,
        score,
        isValid
    };
}

// Add filterPrograms function before loadUserData
window.filterPrograms = function() {
    const selectedCollege = document.getElementById("college")?.value;
    const programSelect = document.getElementById("program");
    const yearSelect = document.getElementById("year-level");
    
    if (!programSelect || !yearSelect) return;
    
    // Store current selections
    const currentProgram = programSelect.value;
    const currentYear = yearSelect.value;
    
    // Enable/disable program select based on college selection
    programSelect.disabled = !selectedCollege;
    
    // Filter programs based on selected college
    Array.from(programSelect.options).forEach(option => {
        const belongsTo = option.dataset.college;
        if (!belongsTo) return;
        
        const shouldShow = belongsTo === selectedCollege;
        option.style.display = shouldShow ? "block" : "none";
        option.disabled = !shouldShow;
    });
    
    // Restore previous program selection if still valid
    if (currentProgram && programSelect.querySelector(`option[value="${currentProgram}"]:not([disabled])`)) {
        programSelect.value = currentProgram;
    } else {
        programSelect.selectedIndex = 0;
    }
    
    // Filter year levels based on college type
    Array.from(yearSelect.options).forEach(option => {
        const yearCollege = option.dataset.college;
        if (!yearCollege) return;
        
        const shouldShow = (selectedCollege === "SHS" && yearCollege === "SHS") || 
                         (selectedCollege !== "SHS" && yearCollege === "College");
        option.style.display = shouldShow ? "block" : "none";
        option.disabled = !shouldShow;
    });
    
    // Restore previous year selection if still valid
    if (currentYear && yearSelect.querySelector(`option[value="${currentYear}"]:not([disabled])`)) {
        yearSelect.value = currentYear;
    } else {
        yearSelect.selectedIndex = 0;
    }
};

async function loadUserData(user) {
    try {
        showLoadingState(true);
        const userDoc = await getDoc(doc(db, "students", user.uid));
        
        if (userDoc.exists()) {
            const userData = userDoc.data();
            
            // Update Personal Information
            if (familyNameInput) {
                familyNameInput.value = userData.personal?.familyName || '';
            }
            if (givenNameInput) {
                givenNameInput.value = userData.personal?.givenName || '';
            }
            if (middleInitialInput) {
                middleInitialInput.value = userData.personal?.middleInitial || '';
            }
            if (ageInput) {
                ageInput.value = userData.personal?.age || '';
            }
            if (birthDateInput) {
                birthDateInput.value = userData.personal?.birthDate || '';
                
                // Calculate and update age if birth date is available
                if (userData.personal?.birthDate) {
                    const today = new Date();
                    const birthDate = new Date(userData.personal.birthDate);
                    let age = today.getFullYear() - birthDate.getFullYear();
                    const monthDiff = today.getMonth() - birthDate.getMonth();
                    
                    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                        age--;
                    }
                    
                    if (ageInput) {
                        ageInput.value = age;
                    }
                }
            }
            if (sexInput) {
                // Get the sex value and convert to lowercase to match option values
                const sexValue = (userData.personal?.sex || '').toLowerCase();
                
                // Check if the value exists in the options
                const optionExists = Array.from(sexInput.options).some(option => 
                    option.value.toLowerCase() === sexValue
                );
                
                // Set the value if it exists in options, otherwise default to first option
                sexInput.value = optionExists ? sexValue : sexInput.options[0].value;
            }

            // Update School Information
            if (studentIdInput) {
                studentIdInput.value = userData.school?.id || '';
            }

            // Store the school data we'll be setting
            const schoolCollege = userData.school?.college || '';
            const schoolProgram = userData.school?.program || '';
            const schoolYearLevel = userData.school?.yearLevel || '';
            
            // First set college without triggering filterPrograms
            if (collegeInput && schoolCollege) {
                collegeInput.value = schoolCollege;
            }

            // Now trigger filterPrograms to set up the dependent dropdowns
            window.filterPrograms();

            // After filtering, set program if it exists and belongs to the selected college
            if (programInput && schoolProgram) {
                const validProgramOption = Array.from(programInput.options).find(option => 
                    option.value === schoolProgram && 
                    option.dataset.college === schoolCollege &&
                    !option.disabled
                );
                if (validProgramOption) {
                    programInput.value = schoolProgram;
                }
            }

            // Finally set year level if it exists and is valid for the college type
            if (yearLevelInput && schoolYearLevel) {
                const validYearOption = Array.from(yearLevelInput.options).find(option => {
                    const yearCollege = option.dataset.college;
                    const isValidYear = (schoolCollege === "SHS" && yearCollege === "SHS") || 
                                     (schoolCollege !== "SHS" && yearCollege === "College");
                    return option.value === schoolYearLevel && isValidYear && !option.disabled;
                });
                if (validYearOption) {
                    yearLevelInput.value = schoolYearLevel;
                }
            }

            // Update email field
            if (emailInput) {
                emailInput.value = userData.account?.email || user.email || '';
            }

            // Store the data in sessionStorage for other pages
            sessionStorage.setItem('studentData', JSON.stringify(userData));
            
            showMessage("Account settings loaded successfully", "success");
        } else {
            showMessage("Account not found", "error");
        }
    } catch (error) {
        console.error("Error loading user data:", error);
        showMessage("Failed to load account settings", "error");
    } finally {
        showLoadingState(false);
    }
}

async function updateUserSettings(e) {
    e.preventDefault();
    
    try {
        showLoadingState(true);
        const user = auth.currentUser;
        if (!user) throw new Error("Not authenticated");

        const newPassword = newPasswordInput.value;
        const currentPassword = currentPasswordInput.value;
        
        if (newPassword) {
            // Verify password strength
            const strength = checkPasswordStrength(newPassword);
            if (!strength.isValid) {
                showError(newPasswordInput, "Password does not meet requirements");
                return;
            }

            // Verify passwords match
            if (newPassword !== confirmPasswordInput.value) {
                showError(confirmPasswordInput, "Passwords do not match");
                return;
            }

            // Reauthenticate before password change
            try {
                const credential = EmailAuthProvider.credential(user.email, currentPassword);
                await reauthenticateWithCredential(user, credential);
            } catch (error) {
                showError(currentPasswordInput, "Current password is incorrect");
                return;
            }

            // Update password
            await updatePassword(user, newPassword);
            
            // Update password metadata in Firestore
            await updateDoc(doc(db, "students", user.uid), {
                account: {
                    passwordLastChanged: new Date().toISOString(),
                    passwordStrength: strength.score
                }
            });
        }

        showMessage("Account settings updated successfully", "success");
        
        // Clear password fields
        if (currentPasswordInput) currentPasswordInput.value = '';
        if (newPasswordInput) newPasswordInput.value = '';
        if (confirmPasswordInput) confirmPasswordInput.value = '';
        
    } catch (error) {
        console.error("Error updating settings:", error);
        showMessage("Failed to update account settings", "error");
    } finally {
        showLoadingState(false);
    }
}

// Password strength indicator
if (newPasswordInput) {
    newPasswordInput.addEventListener('input', function() {
        const strength = checkPasswordStrength(this.value);
        
        if (passwordStrengthIndicator) {
            const strengthText = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength.score - 1] || '';
            const strengthColor = ['red', 'orange', 'yellow', 'lightgreen', 'green'][strength.score - 1] || '';
            
            passwordStrengthIndicator.textContent = strengthText;
            passwordStrengthIndicator.style.color = strengthColor;
        }

        if (passwordRules) {
            // Update password rules indicators
            document.getElementById('rule-length').style.color = strength.length ? 'green' : 'red';
            document.getElementById('rule-uppercase').style.color = strength.upper ? 'green' : 'red';
            document.getElementById('rule-lowercase').style.color = strength.lower ? 'green' : 'red';
            document.getElementById('rule-number').style.color = strength.number ? 'green' : 'red';
            document.getElementById('rule-special').style.color = strength.special ? 'green' : 'red';
        }
    });
}

// Password confirmation
if (confirmPasswordInput && newPasswordInput) {
    confirmPasswordInput.addEventListener('input', function() {
        if (this.value !== newPasswordInput.value) {
            showError(this, "Passwords do not match");
        } else {
            clearError(this);
        }
    });
}

// Form submission
const form = document.querySelector('form');
if (form) {
    form.addEventListener('submit', updateUserSettings);
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    // Initialize filterPrograms
    window.filterPrograms();

    // Add event listener for college dropdown
    if (collegeInput) {
        collegeInput.addEventListener('change', window.filterPrograms);
    }

    // Auth state observer
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            loadUserData(user);
        } else {
            window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
        }
    });

    // Setup signout functionality
    const signoutBtn = document.querySelector('.sign-out-button');
    const signoutModal = document.getElementById('signout-modal');
    const confirmSignoutBtn = document.getElementById('confirm-signout');
    const cancelSignoutBtn = document.getElementById('cancel-signout');

    if (signoutBtn && signoutModal) {
        signoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            signoutModal.style.display = 'flex';
        });

        if (confirmSignoutBtn) {
            confirmSignoutBtn.addEventListener('click', async () => {
                try {
                    await signOut(auth);
                    window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
                } catch (error) {
                    console.error('Error signing out:', error);
                    showMessage("Failed to sign out", "error");
                }
            });
        }

        if (cancelSignoutBtn) {
            cancelSignoutBtn.addEventListener('click', () => {
                signoutModal.style.display = 'none';
            });
        }

        window.addEventListener('click', (e) => {
            if (e.target === signoutModal) {
                signoutModal.style.display = 'none';
            }
        });
    }
}); 