document.addEventListener('DOMContentLoaded', function() {
  const user = firebase.auth().currentUser;
  if (!user) return;

  const cartIcon = document.getElementById('cart-icon');
  const cartModal = document.getElementById('cart-modal');
  const closeCart = document.getElementById('close-cart');
  const cartItemsContainer = document.getElementById('cart-items');
  const cartTotalPrice = document.getElementById('cart-total-price');
  const checkoutBtn = document.getElementById('checkout-btn');

  let cartItems = [];

  // Fetch user's cart from Firestore
  function fetchCartItems() {
      db.collection('users').doc(user.uid).collection('cart').get()
          .then((querySnapshot) => {
              cartItems = [];
              querySnapshot.forEach((doc) => {
                  cartItems.push({
                      id: doc.id,
                      ...doc.data()
                  });
              });
              updateCartDisplay();
          });
  }

  // Update cart display
  function updateCartDisplay() {
      cartItemsContainer.innerHTML = '';
      let total = 0;

      cartItems.forEach((item, index) => {
          const itemTotal = item.price * item.quantity;
          total += itemTotal;

          const cartItemHTML = `
              <div class="cart-item">
                  <img src="${item.imageUrl}" alt="${item.name}">
                  <div class="cart-item-details">
                      <div>${item.name}</div>
                      <div>₱${item.price.toFixed(2)}</div>
                      <div class="quantity-control">
                          <button class="decrease-btn" data-index="${index}">-</button>
                          <span>${item.quantity}</span>
                          <button class="increase-btn" data-index="${index}">+</button>
                      </div>
                  </div>
                  <button class="remove-btn" data-id="${item.id}">Remove</button>
              </div>
          `;
          cartItemsContainer.innerHTML += cartItemHTML;
      });

      cartTotalPrice.textContent = `₱${total.toFixed(2)}`;
  }

  // Add to cart
  function addToCart(item) {
      db.collection('users').doc(user.uid).collection('cart')
          .add({
              name: item.name,
              price: item.price,
              imageUrl: item.imageUrl,
              quantity: 1,
              category: item.category
          })
          .then(() => {
              fetchCartItems();
          });
  }

  // Checkout process
  checkoutBtn.addEventListener('click', function() {
      if (cartItems.length === 0) {
          alert('Your cart is empty');
          return;
      }

      const orderData = {
          userId: user.uid,
          items: cartItems,
          total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
          status: 'pending',
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
      };

      // Create order in Firestore
      db.collection('orders').add(orderData)
          .then((docRef) => {
              // Clear cart after successful order
              cartItems.forEach(item => {
                  db.collection('users').doc(user.uid).collection('cart').doc(item.id).delete();
              });
              alert('Order placed successfully! Order ID: ' + docRef.id);
              fetchCartItems();
          })
          .catch((error) => {
              console.error('Checkout error:', error);
          });
  });

  // Initial cart fetch
  fetchCartItems();
});