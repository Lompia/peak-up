import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  setDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { 
  getStorage, 
  ref, 
  uploadBytes, 
  getDownloadURL 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";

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

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('documentUploadForm');

  const schoolIdInput = document.getElementById('schoolIdUpload');
  const schoolIdDisplay = document.getElementById('schoolIdDisplay');
  const schoolIdError = document.getElementById('schoolIdError');

  const corInput = document.getElementById('corUpload');
  const corDisplay = document.getElementById('corDisplay');
  const corError = document.getElementById('corError');

  let uploadedFiles = {
    schoolId: null,
    cor: null
  };

  // Store form data when page loads
  window.addEventListener('beforeunload', function() {
    const formData = {
      schoolId: uploadedFiles.schoolId ? 'uploaded' : null,
      cor: uploadedFiles.cor ? 'uploaded' : null
    };
    sessionStorage.setItem('documentFormData', JSON.stringify(formData));
  });

  // Restore form data when page loads
  const restoreFormData = () => {
    const savedData = sessionStorage.getItem('documentFormData');
    if (savedData) {
      const formData = JSON.parse(savedData);
      if (formData.schoolId === 'uploaded') {
        schoolIdDisplay.innerHTML = `
          <div class="file-tag">
            📄 Previously uploaded file
            <button type="button" class="remove-button" data-key="schoolId">✖</button>
          </div>
        `;
        schoolIdInput.classList.add('hidden');
      }
      if (formData.cor === 'uploaded') {
        corDisplay.innerHTML = `
          <div class="file-tag">
            📄 Previously uploaded file
            <button type="button" class="remove-button" data-key="cor">✖</button>
          </div>
        `;
        corInput.classList.add('hidden');
      }
    }
  };

  // Call restore function when page loads
  restoreFormData();

  function handleFileUpload(input, key, displayElement, errorElement) {
    const file = input.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      errorElement.textContent = 'Only PDF files are allowed.';
      errorElement.style.display = 'block';
      return;
    }

    uploadedFiles[key] = file;
    errorElement.style.display = 'none';
    updateDisplay(input, displayElement, file.name, key);
  }

  function updateDisplay(input, displayElement, fileName, key) {
    input.classList.add('hidden');
    displayElement.innerHTML = `
      <div class="file-tag">
        📄 ${fileName}
        <button type="button" class="remove-button" data-key="${key}">✖</button>
      </div>
    `;
  }

  function resetDisplay(input, displayElement) {
    input.value = '';
    input.classList.remove('hidden');
    displayElement.innerHTML = '';
  }

  // Global handler for remove buttons
  document.addEventListener('click', function (e) {
    if (e.target.classList.contains('remove-button')) {
      const key = e.target.getAttribute('data-key');
      uploadedFiles[key] = null;

      if (key === 'schoolId') {
        resetDisplay(schoolIdInput, schoolIdDisplay);
      } else if (key === 'cor') {
        resetDisplay(corInput, corDisplay);
      }
    }
  });

  // File input listeners
  schoolIdInput.addEventListener('change', () => {
    handleFileUpload(schoolIdInput, 'schoolId', schoolIdDisplay, schoolIdError);
  });

  corInput.addEventListener('change', () => {
    handleFileUpload(corInput, 'cor', corDisplay, corError);
  });

  // Function to convert file to base64
  function convertToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result)
      reader.onerror = (error) => reject(error)
    })
  }

  // Function to validate file type and size
  function validateFile(file) {
    const validTypes = ["application/pdf", "image/jpeg", "image/png"]
    const maxSize = 5 * 1024 * 1024 // 5MB

    if (!validTypes.includes(file.type)) {
      throw new Error("Invalid file type. Please upload PDF, JPEG, or PNG files only.")
    }

    if (file.size > maxSize) {
      throw new Error("File size exceeds 5MB limit.")
    }

    return true
  }

  // Add showError function
  function showError(input, message) {
    if (!input) return;

    const errorElement = document.createElement("div");
    errorElement.className = "error-message";
    errorElement.textContent = message;

    // Find the appropriate error container
    let errorContainer;
    if (input.id === "schoolIdUpload") {
      errorContainer = schoolIdError;
    } else if (input.id === "corUpload") {
      errorContainer = corError;
    }

    if (errorContainer) {
      errorContainer.textContent = message;
      errorContainer.style.display = "block";
    }
  }

  // Add clearError function
  function clearError(input) {
    if (!input) return;

    let errorContainer;
    if (input.id === "schoolIdUpload") {
      errorContainer = schoolIdError;
    } else if (input.id === "corUpload") {
      errorContainer = corError;
    }

    if (errorContainer) {
      errorContainer.textContent = "";
      errorContainer.style.display = "none";
    }
  }

  // Form submission
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    // Disable submit button and show loading
    const submitButton = document.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.innerHTML = `
        <span class="loading-spinner"></span>
        Uploading Documents...
      `;
      submitButton.style.opacity = "0.8";
    }

    try {
      // Validate uploaded files
      if (!schoolIdInput.files[0]) {
        showError(schoolIdInput, "Please upload your School ID");
        throw new Error("School ID file is required");
      }

      if (!corInput.files[0]) {
        showError(corInput, "Please upload your Certificate of Registration");
        throw new Error("COR file is required");
      }

      // Validate and convert files to base64
      const [schoolIdBase64, corBase64] = await Promise.all([
        (async () => {
          try {
            validateFile(schoolIdInput.files[0]);
            return await convertToBase64(schoolIdInput.files[0]);
          } catch (error) {
            showError(schoolIdInput, error.message);
            throw error;
          }
        })(),
        (async () => {
          try {
            validateFile(corInput.files[0]);
            return await convertToBase64(corInput.files[0]);
          } catch (error) {
            showError(corInput, error.message);
            throw error;
          }
        })(),
      ]);

      // Get temporary user data
      const tempUserData = JSON.parse(sessionStorage.getItem("tempUserData"));
      if (!tempUserData) {
        throw new Error("No user data found. Please complete the signup form first.");
      }

      // Create Firebase Auth account
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        tempUserData.account.email,
        atob(tempUserData.account.passwordHash)
      );
      const uid = userCredential.user.uid;

      // Add document data and set status to pending
      const userData = {
        ...tempUserData,
        status: "pending",
        documents: {
          schoolId: {
            data: schoolIdBase64,
            type: schoolIdInput.files[0].type,
            name: schoolIdInput.files[0].name,
            uploadedAt: new Date().toISOString(),
          },
          cor: {
            data: corBase64,
            type: corInput.files[0].type,
            name: corInput.files[0].name,
            uploadedAt: new Date().toISOString(),
          },
        },
      };

      // Store user data in Firestore (students collection) using UID
      await setDoc(doc(db, "students", uid), userData);

      // Store UID in sessionStorage for status polling
      sessionStorage.setItem("signup_uid", uid);

      // Clear temporary data
      sessionStorage.removeItem("tempUserData");
      sessionStorage.removeItem("documentFormData");

      // Redirect to sign up pending page
      window.location.href = "../SignUpPending/SignUpPending.html";
    } catch (error) {
      console.error("Registration error:", error);

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = "Submit";
        submitButton.style.opacity = "1";
      }

      showError(schoolIdInput, "Registration failed. Please try again.");
    }
  });
});
