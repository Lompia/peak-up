/**
 * StudentOrderCancel.js
 * Dedicated script to handle order cancellation functionality for student orders
 */

// Initialize the cancellation functionality when the document is loaded
document.addEventListener("DOMContentLoaded", () => {
  initCancelOrderFunctionality();
});

/**
 * Initialize the cancel order functionality
 */
function initCancelOrderFunctionality() {
  // Listen for cancel button clicks that may be dynamically added to the DOM
  document.addEventListener('click', function(e) {
    // Check if the clicked element is a cancel order button or its child (like the icon)
    const cancelBtn = e.target.closest('.cancel-order-btn');
    if (cancelBtn) {
      e.preventDefault();
      e.stopPropagation();
      
      try {
        // Get order data from the button's data attribute
        const orderData = JSON.parse(cancelBtn.getAttribute('data-order'));
        if (orderData && orderData.id) {
          openCancelOrderModal(orderData);
        } else {
          console.error('Invalid order data for cancellation');
          showMessage('Error: Could not retrieve order details', 'error');
        }
      } catch (error) {
        console.error('Error parsing order data:', error);
        showMessage('Error: Could not process order details', 'error');
      }
    }
  });

  // Set up the cancel order modal
  setupCancelOrderModal();
}

/**
 * Set up the cancel order modal and its event handlers
 */
function setupCancelOrderModal() {
  const modal = document.getElementById("cancel-order-modal");
  if (!modal) {
    console.error("Cancel order modal not found in the DOM");
    return;
  }

  const closeModal = modal.querySelector(".close-modal");
  const cancelButton = modal.querySelector("#cancel-cancellation");
  const otherReasonInput = document.getElementById("other-reason");
  const reasonOptions = document.querySelectorAll('input[name="cancellationReason"]');

  // Create a function to close the modal
  const closeModalHandler = () => {
    modal.classList.remove("active");
    document.body.style.overflow = "";
    
    // Reset form
    reasonOptions.forEach((option) => (option.checked = false));
    if (otherReasonInput) {
      otherReasonInput.value = "";
      otherReasonInput.style.display = "none";
    }
  };

  // Add event listeners to close the modal
  if (closeModal) {
    closeModal.addEventListener('click', closeModalHandler);
  }
  
  if (cancelButton) {
    cancelButton.addEventListener('click', closeModalHandler);
  }

  // Close modal when clicking outside the modal content
  modal.addEventListener('click', function(e) {
    if (e.target === modal) {
      closeModalHandler();
    }
  });

  // Toggle other reason input visibility
  reasonOptions.forEach((option) => {
    option.addEventListener("change", () => {
      if (otherReasonInput) {
        otherReasonInput.style.display = option.value === "Other" ? "block" : "none";
      }
    });
  });
}

/**
 * Open the cancel order modal with the given order data
 * @param {Object} order - The order data to cancel
 */
function openCancelOrderModal(order) {
  const modal = document.getElementById("cancel-order-modal");
  if (!modal) {
    console.error("Cancel order modal not found");
    return;
  }

  const confirmButton = modal.querySelector("#confirm-cancellation");
  const otherReasonInput = document.getElementById("other-reason");
  const reasonOptions = document.querySelectorAll('input[name="cancellationReason"]');

  // Reset form
  reasonOptions.forEach((option) => (option.checked = false));
  if (otherReasonInput) {
    otherReasonInput.value = "";
    otherReasonInput.style.display = "none";
  }

  // Show the modal with animation
  modal.classList.add("active");
  document.body.style.overflow = "hidden";

  // Handle confirm cancellation
  if (confirmButton) {
    // Remove any existing event listeners to prevent duplicates
    const newConfirmButton = confirmButton.cloneNode(true);
    confirmButton.parentNode.replaceChild(newConfirmButton, confirmButton);
    
    newConfirmButton.addEventListener('click', async () => {
      const selectedReason = document.querySelector('input[name="cancellationReason"]:checked');

      if (!selectedReason) {
        alert("Please select a reason for cancellation");
        return;
      }

      let reason = selectedReason.value;
      if (reason === "Other") {
        reason = otherReasonInput.value.trim() || "No reason provided";
      }

      try {
        // Show loading state
        newConfirmButton.disabled = true;
        newConfirmButton.textContent = "Cancelling...";

        // Get Firebase instances
        const db = window.firebase.firestore();
        const auth = window.firebase.auth();
        
        if (!db || !auth || !auth.currentUser) {
          throw new Error("Firebase not initialized or user not logged in");
        }

        // Update order status in Firestore
        await db.collection("orders").doc(order.id).update({
          status: "cancelled",
          cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
          cancellationReason: reason,
          updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        });

        // Also update in user's orders subcollection if it exists
        try {
          const userDoc = await db.collection("students").doc(auth.currentUser.uid).get();
          if (userDoc.exists) {
            await db.collection("students").doc(auth.currentUser.uid).collection("orders").doc(order.id).update({
              status: "cancelled",
              cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
              cancellationReason: reason,
            });
          }
        } catch (userOrderError) {
          console.error("Error updating user order:", userOrderError);
          // Continue even if user order update fails
        }

        // Close modal and show success message
        modal.classList.remove("active");
        document.body.style.overflow = "";
        showMessage("Order has been cancelled successfully", "success");

        // Reload orders if the function exists
        if (typeof window.loadOrders === 'function') {
          window.loadOrders("to-pick-up");
          window.loadOrders("cancelled");
        } else if (typeof loadOrders === 'function') {
          loadOrders("to-pick-up");
          loadOrders("cancelled");
        } else {
          // If loadOrders function is not available, refresh the page
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        }
      } catch (error) {
        console.error("Error cancelling order:", error);
        showMessage("Failed to cancel order. Please try again.", "error");
      } finally {
        newConfirmButton.disabled = false;
        newConfirmButton.textContent = "Confirm Cancellation";
      }
    });
  }
}

/**
 * Show a message to the user
 * @param {string} message - The message to display
 * @param {string} type - The type of message (info, success, error)
 */
function showMessage(message, type = "info") {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${type}`;
  messageDiv.textContent = message;

  // Add to the page
  document.body.appendChild(messageDiv);

  // Remove after 5 seconds
  setTimeout(() => {
    messageDiv.classList.add("fade-out");
    setTimeout(() => messageDiv.remove(), 300);
  }, 5000);
}
