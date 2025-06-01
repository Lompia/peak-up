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

  // Form submission
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    let valid = true;

    if (!uploadedFiles.schoolId) {
      schoolIdError.textContent = 'Please upload your School ID.';
      schoolIdError.style.display = 'block';
      valid = false;
    } else {
      schoolIdError.style.display = 'none';
    }

    if (!uploadedFiles.cor) {
      corError.textContent = 'Please upload your COR.';
      corError.style.display = 'block';
      valid = false;
    } else {
      corError.style.display = 'none';
    }

    if (!valid) return;

    try {
      // Get the stored user data
      const tempUserData = JSON.parse(sessionStorage.getItem('tempUserData'));

      if (!tempUserData) {
        throw new Error('User data not found. Please try signing up again.');
      }

      // Create Firebase Auth account
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        tempUserData.account.email,
        atob(tempUserData.account.passwordHash)
      );

      // Add UID to user data
      tempUserData.account.uid = userCredential.user.uid;
      tempUserData.account.passwordMetadata = {
        lastChanged: new Date().toISOString(),
        strength: checkPasswordStrength(atob(tempUserData.account.passwordHash)).score
      };

      // Upload documents to Firebase Storage
      const storage = getStorage();
      const schoolIdRef = ref(storage, `documents/${userCredential.user.uid}/schoolId.pdf`);
      const corRef = ref(storage, `documents/${userCredential.user.uid}/cor.pdf`);

      await uploadBytes(schoolIdRef, uploadedFiles.schoolId);
      await uploadBytes(corRef, uploadedFiles.cor);

      // Get download URLs
      const schoolIdUrl = await getDownloadURL(schoolIdRef);
      const corUrl = await getDownloadURL(corRef);

      // Add document URLs to user data
      tempUserData.documents = {
        schoolId: schoolIdUrl,
        cor: corUrl,
        uploadedAt: new Date().toISOString()
      };

      // Upload user data to Firestore
      await setDoc(doc(db, 'students', userCredential.user.uid), tempUserData);

      // Clear temporary data
      sessionStorage.removeItem('tempUserData');
      sessionStorage.removeItem('documentFormData');

      // Redirect to profile page
      window.location.href = '../StudentProfile/StudentProfile.html';
    } catch (error) {
      console.error('Error uploading documents:', error);
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          alert('This email is already registered. Please use a different email address.');
          window.location.href = '../StudentSignUp/StudentSignUp.html';
          break;
        case 'auth/weak-password':
          alert('Password is too weak. Please try again with a stronger password.');
          window.location.href = '../StudentSignUp/StudentSignUp.html';
          break;
        case 'auth/invalid-email':
          alert('Invalid email address. Please try again with a valid email.');
          window.location.href = '../StudentSignUp/StudentSignUp.html';
          break;
        default:
          alert('Error uploading documents. Please try again.');
      }
    }
  });
});
