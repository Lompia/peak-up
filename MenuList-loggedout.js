document.addEventListener('DOMContentLoaded', function() {
    // Handle category expansion
    const categoryHeaders = document.querySelectorAll('.category-header');
    categoryHeaders.forEach(header => {
        header.addEventListener('click', function() {
            const categoryBox = this.closest('.category-box');
            const menuItems = categoryBox.querySelector('.menu-items');
            const expandBtn = this.querySelector('.expand-btn i');
            
            categoryBox.classList.toggle('open');
            if (categoryBox.classList.contains('open')) {
                menuItems.style.maxHeight = menuItems.scrollHeight + 'px';
                expandBtn.style.transform = 'rotate(180deg)';
            } else {
                menuItems.style.maxHeight = '0';
                expandBtn.style.transform = 'rotate(0)';
            }
        });
    });

    // Initialize all categories as open
    categoryHeaders.forEach(header => {
        const categoryBox = header.closest('.category-box');
        const menuItems = categoryBox.querySelector('.menu-items');
        const expandBtn = header.querySelector('.expand-btn i');
        
        categoryBox.classList.add('open');
        menuItems.style.maxHeight = menuItems.scrollHeight + 'px';
        expandBtn.style.transform = 'rotate(180deg)';
    });

    // Handle horizontal scrolling with mouse drag
    const menuLists = document.querySelectorAll('.menu-items');
    menuLists.forEach(menuList => {
        let isDown = false;
        let startX;
        let scrollLeft;

        menuList.addEventListener('mousedown', (e) => {
            isDown = true;
            menuList.style.cursor = 'grabbing';
            startX = e.pageX - menuList.offsetLeft;
            scrollLeft = menuList.scrollLeft;
        });

        menuList.addEventListener('mouseleave', () => {
            isDown = false;
            menuList.style.cursor = 'grab';
        });

        menuList.addEventListener('mouseup', () => {
            isDown = false;
            menuList.style.cursor = 'grab';
        });

        menuList.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - menuList.offsetLeft;
            const walk = (x - startX) * 2;
            menuList.scrollLeft = scrollLeft - walk;
        });
    });

    // Handle login and signup buttons
    const loginButton = document.querySelector('.login-button');
    const signupButton = document.querySelector('.signup-button');

    loginButton.addEventListener('click', () => {
        // Redirect to login page
        window.location.href = 'login.html';
    });

    signupButton.addEventListener('click', () => {
        // Redirect to signup page
        window.location.href = 'signup.html';
    });

    // Handle menu item clicks (show login prompt)
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            // Redirect to login page when clicking any menu item
            window.location.href = 'login.html';
        });
    });
}); 