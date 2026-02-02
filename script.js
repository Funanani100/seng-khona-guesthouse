/**
 * Serenity Guesthouse JavaScript
 * Contains functionality for:
 * - Mobile navigation toggle
 * - Image gallery lightbox
 * - Booking form validation
 * - Smooth scroll
 * - FAQ accordion
 * - Form submissions
 */

// DOM Ready Function
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeLightbox();
    initializeBookingForm();
    initializeContactForm();
    initializeFAQ();
    initializeSmoothScroll();
    initializeRoomFilter();
    initializeGalleryFilter();

    // Set minimum dates for booking forms
    setMinDates();
});

/* -------------------------
   Utility / Formatting
   ------------------------- */
function formatCurrency(amount) {
    if (typeof amount !== 'number' || isNaN(amount)) amount = 0;
    return amount.toLocaleString('en-ZA', { style: 'currency', currency: 'ZAR' });
}

/**
 * Mobile Navigation Toggle
 */
function initializeNavigation() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');

            // Update aria-expanded attribute for accessibility
            const isExpanded = hamburger.classList.contains('active');
            hamburger.setAttribute('aria-expanded', isExpanded);
        });

        // Close menu when clicking on a link
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                hamburger.setAttribute('aria-expanded', 'false');
            });
        });

        // Close menu when clicking outside
        document.addEventListener('click', function(event) {
            if (!hamburger.contains(event.target) && !navMenu.contains(event.target)) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                hamburger.setAttribute('aria-expanded', 'false');
            }
        });
    }
}

/**
 * Image Gallery Lightbox
 */
function initializeLightbox() {
    const lightbox = document.getElementById('lightbox');
    const lightboxImage = document.getElementById('lightbox-image');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.querySelector('.lightbox-close');
    const lightboxPrev = document.querySelector('.lightbox-prev');
    const lightboxNext = document.querySelector('.lightbox-next');
    const currentIndexElement = document.getElementById('current-index');
    const totalImagesElement = document.getElementById('total-images');

    const galleryImages = document.querySelectorAll('.gallery-image');
    let currentImageIndex = 0;

    // Set total images count
    if (totalImagesElement && galleryImages.length > 0) {
        totalImagesElement.textContent = galleryImages.length;
    }

    // Open lightbox when clicking on gallery images
    galleryImages.forEach((image, index) => {
        image.addEventListener('click', () => {
            openLightbox(index);
        });

        // Also allow Enter key for accessibility
        image.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                openLightbox(index);
            }
        });
    });

    function openLightbox(index) {
        currentImageIndex = index;
        updateLightbox();
        if (!lightbox) return;
        lightbox.style.display = 'flex';
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; // Prevent scrolling

        // Placeholder display
        if (lightboxImage) {
            lightboxImage.innerHTML = `
                <i class="fas fa-image" style="font-size: 4rem; color: var(--gold);"></i>
                <p style="margin-top: 1rem;">Image ${index + 1} Preview</p>
                <p style="font-size: 0.875rem; margin-top: 0.5rem;">In a real implementation, this would show the actual image</p>
            `;
        }

        // Set caption if available
        const captionElement = galleryImages[index].querySelector('.image-caption');
        if (captionElement && lightboxCaption) {
            lightboxCaption.textContent = captionElement.textContent;
        }
    }

    function updateLightbox() {
        if (currentIndexElement) {
            currentIndexElement.textContent = currentImageIndex + 1;
        }
    }

    function closeLightbox() {
        if (!lightbox) return;
        lightbox.style.display = 'none';
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = 'auto'; // Re-enable scrolling
    }

    function showPrevImage() {
        currentImageIndex = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
        updateLightbox();
        // In real implementation, update the image here
    }

    function showNextImage() {
        currentImageIndex = (currentImageIndex + 1) % galleryImages.length;
        updateLightbox();
        // In real implementation, update the image here
    }

    // Event listeners for lightbox controls
    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
    }

    if (lightboxPrev) {
        lightboxPrev.addEventListener('click', showPrevImage);
    }

    if (lightboxNext) {
        lightboxNext.addEventListener('click', showNextImage);
    }

    // Close lightbox with Escape key
    document.addEventListener('keydown', (e) => {
        if (!lightbox) return;
        if (e.key === 'Escape' && lightbox.style.display === 'flex') {
            closeLightbox();
        }

        // Navigation with arrow keys
        if (lightbox.style.display === 'flex') {
            if (e.key === 'ArrowLeft') {
                showPrevImage();
            } else if (e.key === 'ArrowRight') {
                showNextImage();
            }
        }
    });

    // Close lightbox when clicking outside the image
    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) {
                closeLightbox();
            }
        });
    }
}

/**
 * Booking Form Validation and Processing
 */
function initializeBookingForm() {
    const bookingForm = document.getElementById('booking-form');
    const confirmationModal = document.getElementById('confirmation-modal');
    const modalClose = document.querySelector('.modal-close');
    const returnHomeBtn = document.getElementById('return-home');
    const printReservationBtn = document.getElementById('print-reservation');

    if (!bookingForm) return;

    // Set up date inputs
    const checkInInput = document.getElementById('check-in');
    const checkOutInput = document.getElementById('check-out');
    const nightsInput = document.getElementById('nights');

    // Room type price mapping (per night)
    const roomPrices = {
        'standard': 119,
        'deluxe': 149,
        'executive': 229,
        'family': 279,
        'presidential': 399
    };

    /**
     * Promotion and discount computation
     * - free nights: 1 free night for every 4 nights booked (i.e. floor(nights / 4))
     * - weekend discount: 15% off for Friday & Saturday nights (applies only to paid nights)
     */
    function computePromotions(roomRate, nights, checkInDateStr) {
        const result = {
            freeNights: 0,
            freeNightsAmount: 0,
            weekendNightsTotal: 0,
            weekendDiscountAmount: 0
        };

        if (!checkInDateStr || !nights || nights <= 0) return result;

        const checkInDate = new Date(checkInDateStr);
        if (isNaN(checkInDate.getTime())) return result;

        // Free nights
        const freeNights = Math.floor(nights / 4); // 1 free for every 4 nights
        result.freeNights = freeNights;
        result.freeNightsAmount = freeNights * roomRate;

        // Count weekend nights (Friday=5, Saturday=6)
        let weekendCount = 0;
        for (let i = 0; i < nights; i++) {
            const d = new Date(checkInDate);
            d.setDate(d.getDate() + i);
            const day = d.getDay();
            if (day === 5 || day === 6) weekendCount++;
        }
        result.weekendNightsTotal = weekendCount;

        // Some of those weekend nights might be covered by free nights.
        // Reduce weekend-eligible nights by number of free nights applied (we assume free nights apply to any nights, so they reduce weekend discount potential).
        const freeNightsAppliedToWeekend = Math.min(freeNights, weekendCount);
        const weekendNightsCharged = Math.max(0, weekendCount - freeNightsAppliedToWeekend);

        result.weekendDiscountAmount = weekendNightsCharged * roomRate * 0.15;

        return result;
    }

    // Calculate and update nights when dates change
    function updateNightsAndPrice() {
        if (checkInInput && checkOutInput && nightsInput) {
            if (checkInInput.value && checkOutInput.value) {
                const checkInDate = new Date(checkInInput.value);
                const checkOutDate = new Date(checkOutInput.value);

                // Ensure check-out is after check-in
                if (checkOutDate <= checkInDate) {
                    checkOutInput.value = '';
                    nightsInput.value = 0;
                    updatePriceSummary();
                    return;
                }

                // Calculate difference in days (nights)
                const timeDiff = checkOutDate.getTime() - checkInDate.getTime();
                // Using Math.round for safety, but days should be integer
                const nights = Math.ceil(timeDiff / (1000 * 3600 * 24));
                nightsInput.value = nights;
                updatePriceSummary();
            } else {
                // if one of the dates is missing, set nights to 0
                nightsInput.value = 0;
                updatePriceSummary();
            }
        }
    }

    // Make these functions available globally so setMinDates can call them
    window.updateNightsAndPrice = updateNightsAndPrice;

    // Update price summary based on selections
    function updatePriceSummary() {
        const roomTypeSelect = document.getElementById('room-type');
        const roomType = roomTypeSelect ? roomTypeSelect.value : '';
        const nights = parseInt(nightsInput.value) || 0;
        const roomRateElement = document.getElementById('room-rate');
        const summaryNightsElement = document.getElementById('summary-nights');
        const taxAmountElement = document.getElementById('tax-amount');
        const totalAmountElement = document.getElementById('total-amount');

        // Ensure discount row exists (we'll insert it dynamically if needed)
        let discountRow = document.getElementById('discount-row');
        let discountAmountElement = document.getElementById('discount-amount');
        const taxRowElement = taxAmountElement ? taxAmountElement.closest('.summary-row') : null;

        if (!discountRow && taxRowElement) {
            discountRow = document.createElement('div');
            discountRow.className = 'summary-row';
            discountRow.id = 'discount-row';
            discountRow.innerHTML = `<span>Discounts:</span><span id="discount-amount">R0.00</span>`;
            taxRowElement.parentNode.insertBefore(discountRow, taxRowElement);
            discountAmountElement = document.getElementById('discount-amount');
        }

        if (roomType && roomPrices[roomType] && nights > 0) {
            const roomRate = roomPrices[roomType];
            // Compute promotions
            const promos = computePromotions(roomRate, nights, checkInInput.value);

            // subtotal before discounts (just for reference)
            const grossSubtotal = roomRate * nights;

            // Apply free nights (reduce payable nights)
            const payableNights = Math.max(0, nights - promos.freeNights);
            const subtotalAfterFree = payableNights * roomRate;

            // Weekend discount (already computed in promos) applies on top of free-night-adjusted nights
            const weekendDiscount = promos.weekendDiscountAmount;

            // Subtotal after all discounts
            const subtotalAfterDiscounts = Math.max(0, subtotalAfterFree - weekendDiscount);

            // Taxes (10% of subtotal after discounts)
            const tax = subtotalAfterDiscounts * 0.10;

            // Final total
            const total = subtotalAfterDiscounts + tax;

            // Update UI
            if (roomRateElement) roomRateElement.textContent = `${formatCurrency(roomRate)} / night`;
            if (summaryNightsElement) summaryNightsElement.textContent = nights.toString();
            if (discountAmountElement) discountAmountElement.textContent = `- ${formatCurrency(promos.freeNightsAmount + weekendDiscount)}`;
            if (taxAmountElement) taxAmountElement.textContent = formatCurrency(tax);
            if (totalAmountElement) totalAmountElement.textContent = formatCurrency(total);

            // Add a small tooltip / details on discounts (insert or update)
            // We'll add an aria-describedby or data attribute for screen readers if needed
            if (discountRow) {
                // Using the discountRow title attribute to give more detail for accessibility
                const discountDetails = [];
                if (promos.freeNights > 0) discountDetails.push(`${promos.freeNights} free night(s) (${formatCurrency(promos.freeNightsAmount)})`);
                if (promos.weekendNightsTotal > 0) discountDetails.push(`${promos.weekendNightsTotal} weekend night(s), discount ${formatCurrency(promos.weekendDiscountAmount)}`);
                discountRow.setAttribute('title', discountDetails.join(' • '));
            }
        } else {
            // Reset summary
            if (roomRateElement) roomRateElement.textContent = formatCurrency(0);
            if (summaryNightsElement) summaryNightsElement.textContent = '0';
            if (discountAmountElement) discountAmountElement.textContent = formatCurrency(0);
            if (taxAmountElement) taxAmountElement.textContent = formatCurrency(0);
            if (totalAmountElement) totalAmountElement.textContent = formatCurrency(0);
        }
    }

    // Make price summary updater globally available too
    window.updatePriceSummary = updatePriceSummary;

    // Event listeners for date inputs
    if (checkInInput && checkOutInput) {
        checkInInput.addEventListener('change', function() {
            if (this.value) {
                // Set check-out min date to day after check-in
                const minCheckOut = new Date(this.value);
                minCheckOut.setDate(minCheckOut.getDate() + 1);
                checkOutInput.min = minCheckOut.toISOString().split('T')[0];

                // If check-out is before new min date, clear it
                if (checkOutInput.value && new Date(checkOutInput.value) <= new Date(this.value)) {
                    checkOutInput.value = '';
                }

                updateNightsAndPrice();
            }
        });

        checkOutInput.addEventListener('change', updateNightsAndPrice);
    }

    // Update price when room type changes
    const roomTypeSelect = document.getElementById('room-type');
    if (roomTypeSelect) {
        roomTypeSelect.addEventListener('change', updatePriceSummary);
    }

    // Form validation / submission
    bookingForm.addEventListener('submit', function(e) {
        e.preventDefault();

        if (validateBookingForm()) {
            // Get form data
            const formData = {
                name: document.getElementById('full-name').value,
                email: document.getElementById('email').value,
                phone: document.getElementById('phone').value,
                guests: document.getElementById('guests').value,
                checkIn: checkInInput.value,
                checkOut: checkOutInput.value,
                roomType: roomTypeSelect ? roomTypeSelect.options[roomTypeSelect.selectedIndex].text : '',
                nights: nightsInput.value,
                requests: document.getElementById('requests').value,
                total: document.getElementById('total-amount').textContent
            };

            // Generate a reservation ID
            const reservationId = 'SG-' + new Date().getFullYear() + '-' +
                Math.floor(1000 + Math.random() * 9000);

            // Update confirmation modal with reservation details
            document.getElementById('reservation-id').textContent = reservationId;
            document.getElementById('summary-checkin').textContent = formatDate(formData.checkIn);
            document.getElementById('summary-checkout').textContent = formatDate(formData.checkOut);
            document.getElementById('summary-room').textContent = formData.roomType;
            document.getElementById('summary-total').textContent = formData.total;

            // Show confirmation modal
            confirmationModal.style.display = 'flex';
            confirmationModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';

            // In a real application, you would send the data to a server here
            console.log('Booking submitted:', formData);

            // Reset form
            bookingForm.reset();
            // Reset dates to defaults and update summary
            setMinDates();
            updatePriceSummary();
        }
    });

    // Modal close functionality
    if (modalClose) {
        modalClose.addEventListener('click', function() {
            confirmationModal.style.display = 'none';
            confirmationModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = 'auto';
        });
    }

    // Return home button
    if (returnHomeBtn) {
        returnHomeBtn.addEventListener('click', function() {
            window.location.href = 'index.html';
        });
    }

    // Print reservation button
    if (printReservationBtn) {
        printReservationBtn.addEventListener('click', function() {
            window.print();
        });
    }

    // Close modal when clicking outside
    if (confirmationModal) {
        confirmationModal.addEventListener('click', function(e) {
            if (e.target === confirmationModal) {
                confirmationModal.style.display = 'none';
                confirmationModal.setAttribute('aria-hidden', 'true');
                document.body.style.overflow = 'auto';
            }
        });
    }

    // Initial update on load (if default dates are set)
    setTimeout(() => {
        updateNightsAndPrice();
        updatePriceSummary();
    }, 50);

    // Validate booking form
    function validateBookingForm() {
        let isValid = true;
        const errors = {};

        // Name validation
        const nameInput = document.getElementById('full-name');
        const nameError = document.getElementById('name-error');
        if (!nameInput.value.trim()) {
            errors.name = 'Full name is required';
            isValid = false;
        } else if (nameInput.value.trim().length < 2) {
            errors.name = 'Name must be at least 2 characters';
            isValid = false;
        }

        // Email validation
        const emailInput = document.getElementById('email');
        const emailError = document.getElementById('email-error');
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailInput.value.trim()) {
            errors.email = 'Email is required';
            isValid = false;
        } else if (!emailRegex.test(emailInput.value)) {
            errors.email = 'Please enter a valid email address';
            isValid = false;
        }

        // Phone validation
        const phoneInput = document.getElementById('phone');
        const phoneError = document.getElementById('phone-error');
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
        if (!phoneInput.value.trim()) {
            errors.phone = 'Phone number is required';
            isValid = false;
        } else if (!phoneRegex.test(phoneInput.value.replace(/[\s\-\(\)]/g, ''))) {
            errors.phone = 'Please enter a valid phone number';
            isValid = false;
        }

        // Guests validation
        const guestsInput = document.getElementById('guests');
        const guestsError = document.getElementById('guests-error');
        if (!guestsInput.value) {
            errors.guests = 'Number of guests is required';
            isValid = false;
        }

        // Check-in validation
        const checkinError = document.getElementById('checkin-error');
        if (!checkInInput.value) {
            errors.checkin = 'Check-in date is required';
            isValid = false;
        }

        // Check-out validation
        const checkoutError = document.getElementById('checkout-error');
        if (!checkOutInput.value) {
            errors.checkout = 'Check-out date is required';
            isValid = false;
        } else if (checkInInput.value && checkOutInput.value) {
            const checkInDate = new Date(checkInInput.value);
            const checkOutDate = new Date(checkOutInput.value);
            if (checkOutDate <= checkInDate) {
                errors.checkout = 'Check-out must be after check-in date';
                isValid = false;
            }
        }

        // Room type validation
        const roomError = document.getElementById('room-error');
        if (!roomTypeSelect.value) {
            errors.room = 'Room type is required';
            isValid = false;
        }

        // Terms validation
        const termsInput = document.getElementById('terms');
        const termsError = document.getElementById('terms-error');
        if (!termsInput.checked) {
            errors.terms = 'You must agree to the terms and conditions';
            isValid = false;
        }

        // Display errors
        const errorElements = {
            name: nameError,
            email: emailError,
            phone: phoneError,
            guests: guestsError,
            checkin: checkinError,
            checkout: checkoutError,
            room: roomError,
            terms: termsError
        };

        // Clear all error messages first
        Object.values(errorElements).forEach(element => {
            if (element) {
                element.textContent = '';
                element.style.display = 'none';
            }
        });

        // Show relevant error messages
        Object.keys(errors).forEach(key => {
            if (errorElements[key]) {
                errorElements[key].textContent = errors[key];
                errorElements[key].style.display = 'block';
            }
        });

        return isValid;
    }
}

/**
 * Contact Form Validation and Processing
 */
function initializeContactForm() {
    const contactForm = document.getElementById('contact-form');
    const contactModal = document.getElementById('contact-success-modal');
    const closeContactModal = document.getElementById('close-contact-modal');
    const modalCloseButtons = document.querySelectorAll('.modal-close');

    if (!contactForm) return;

    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();

        if (validateContactForm()) {
            // Get form data
            const formData = {
                name: document.getElementById('contact-name').value,
                email: document.getElementById('contact-email').value,
                phone: document.getElementById('contact-phone').value,
                subject: document.getElementById('contact-subject').options[document.getElementById('contact-subject').selectedIndex].text,
                message: document.getElementById('contact-message').value,
                newsletter: document.getElementById('contact-newsletter').checked
            };

            // Show success modal
            if (contactModal) {
                contactModal.style.display = 'flex';
                contactModal.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
            }

            // In a real application, you would send the data to a server here
            console.log('Contact form submitted:', formData);

            // Reset form
            contactForm.reset();
        }
    });

    // Close modal functionality
    if (closeContactModal) {
        closeContactModal.addEventListener('click', function() {
            if (contactModal) {
                contactModal.style.display = 'none';
                contactModal.setAttribute('aria-hidden', 'true');
                document.body.style.overflow = 'auto';
            }
        });
    }

    // Generic modal close for all modals
    modalCloseButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) {
                modal.style.display = 'none';
                modal.setAttribute('aria-hidden', 'true');
                document.body.style.overflow = 'auto';
            }
        });
    });

    // Close modal when clicking outside
    if (contactModal) {
        contactModal.addEventListener('click', function(e) {
            if (e.target === contactModal) {
                contactModal.style.display = 'none';
                contactModal.setAttribute('aria-hidden', 'true');
                document.body.style.overflow = 'auto';
            }
        });
    }

    // Validate contact form
    function validateContactForm() {
        let isValid = true;
        const errors = {};

        // Name validation
        const nameInput = document.getElementById('contact-name');
        const nameError = document.getElementById('contact-name-error');
        if (!nameInput.value.trim()) {
            errors.name = 'Full name is required';
            isValid = false;
        } else if (nameInput.value.trim().length < 2) {
            errors.name = 'Name must be at least 2 characters';
            isValid = false;
        }

        // Email validation
        const emailInput = document.getElementById('contact-email');
        const emailError = document.getElementById('contact-email-error');
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailInput.value.trim()) {
            errors.email = 'Email is required';
            isValid = false;
        } else if (!emailRegex.test(emailInput.value)) {
            errors.email = 'Please enter a valid email address';
            isValid = false;
        }

        // Subject validation
        const subjectInput = document.getElementById('contact-subject');
        const subjectError = document.getElementById('contact-subject-error');
        if (!subjectInput.value) {
            errors.subject = 'Subject is required';
            isValid = false;
        }

        // Message validation
        const messageInput = document.getElementById('contact-message');
        const messageError = document.getElementById('contact-message-error');
        if (!messageInput.value.trim()) {
            errors.message = 'Message is required';
            isValid = false;
        } else if (messageInput.value.trim().length < 10) {
            errors.message = 'Message must be at least 10 characters';
            isValid = false;
        }

        // Display errors
        const errorElements = {
            name: nameError,
            email: emailError,
            subject: subjectError,
            message: messageError
        };

        // Clear all error messages first
        Object.values(errorElements).forEach(element => {
            if (element) {
                element.textContent = '';
                element.style.display = 'none';
            }
        });

        // Show relevant error messages
        Object.keys(errors).forEach(key => {
            if (errorElements[key]) {
                errorElements[key].textContent = errors[key];
                errorElements[key].style.display = 'block';
            }
        });

        return isValid;
    }
}

/**
 * FAQ Accordion
 */
function initializeFAQ() {
    const faqQuestions = document.querySelectorAll('.faq-question');

    faqQuestions.forEach(question => {
        question.addEventListener('click', function() {
            const answer = this.nextElementSibling;
            const isExpanded = this.getAttribute('aria-expanded') === 'true';

            // Close all other FAQs
            faqQuestions.forEach(q => {
                if (q !== this) {
                    q.setAttribute('aria-expanded', 'false');
                    q.nextElementSibling.classList.remove('open');
                }
            });

            // Toggle current FAQ
            this.setAttribute('aria-expanded', !isExpanded);
            answer.classList.toggle('open');
        });
    });
}

/**
 * Smooth Scroll for Internal Links
 */
function initializeSmoothScroll() {
    // Select all links with hashes
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        // Skip if link doesn't actually have a hash or is for a different page
        if (anchor.getAttribute('href') === '#' ||
            anchor.getAttribute('href').startsWith('#!') ||
            anchor.getAttribute('href').includes('/')) {
            return;
        }

        anchor.addEventListener('click', function(e) {
            e.preventDefault();

            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                // Close mobile menu if open
                const hamburger = document.querySelector('.hamburger');
                const navMenu = document.querySelector('.nav-menu');
                if (hamburger && navMenu && hamburger.classList.contains('active')) {
                    hamburger.classList.remove('active');
                    navMenu.classList.remove('active');
                    hamburger.setAttribute('aria-expanded', 'false');
                }

                // Calculate position (accounting for fixed header)
                const headerHeight = document.querySelector('.header').offsetHeight;
                const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

/**
 * Room Filtering (Rooms Page)
 */
function initializeRoomFilter() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const roomCards = document.querySelectorAll('.room-card-full');

    if (filterButtons.length === 0 || roomCards.length === 0) return;

    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Update active button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');

            const filter = this.getAttribute('data-filter');

            // Filter room cards
            roomCards.forEach(card => {
                if (filter === 'all' || card.getAttribute('data-category') === filter) {
                    card.style.display = 'grid';
                    setTimeout(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'translateY(0)';
                    }, 10);
                } else {
                    card.style.opacity = '0';
                    card.style.transform = 'translateY(20px)';
                    setTimeout(() => {
                        card.style.display = 'none';
                    }, 300);
                }
            });
        });
    });
}

/**
 * Gallery Filtering (Gallery Page)
 */
function initializeGalleryFilter() {
    const filterButtons = document.querySelectorAll('.gallery-filter-btn');
    const galleryItems = document.querySelectorAll('.gallery-item-full');

    if (filterButtons.length === 0 || galleryItems.length === 0) return;

    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Update active button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');

            const filter = this.getAttribute('data-filter');

            // Filter gallery items
            galleryItems.forEach(item => {
                if (filter === 'all' || item.getAttribute('data-category') === filter) {
                    item.style.display = 'block';
                    setTimeout(() => {
                        item.style.opacity = '1';
                        item.style.transform = 'scale(1)';
                    }, 10);
                } else {
                    item.style.opacity = '0';
                    item.style.transform = 'scale(0.8)';
                    setTimeout(() => {
                        item.style.display = 'none';
                    }, 300);
                }
            });
        });
    });
}

/**
 * Set minimum dates for booking forms
 */
function setMinDates() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Format dates as YYYY-MM-DD
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    // Set min dates for check-in and check-out
    const checkInInput = document.getElementById('check-in');
    const checkOutInput = document.getElementById('check-out');

    if (checkInInput) {
        checkInInput.min = todayStr;
        // If field empty, set default to today
        if (!checkInInput.value) checkInInput.value = todayStr;
    }

    if (checkOutInput) {
        checkOutInput.min = tomorrowStr;
        if (!checkOutInput.value) checkOutInput.value = tomorrowStr;
    }

    // Also update nights and price if functions exist
    setTimeout(() => {
        if (typeof window.updateNightsAndPrice === 'function') {
            window.updateNightsAndPrice();
        }
        if (typeof window.updatePriceSummary === 'function') {
            window.updatePriceSummary();
        }
    }, 100);

    // Contact form date inputs (if any)
    const contactDateInputs = document.querySelectorAll('input[type="date"]');
    contactDateInputs.forEach(input => {
        if (!input.id || (!input.id.includes('check-in') && !input.id.includes('check-out'))) {
            input.min = todayStr;
        }
    });
}

/**
 * Helper function to update nights and price if the function exists
 */
function updateNightsAndPriceIfExists() {
    if (typeof window.updateNightsAndPrice === 'function') {
        window.updateNightsAndPrice();
    }

    if (typeof window.updatePriceSummary === 'function') {
        window.updatePriceSummary();
    }
}

/**
 * Format date for display
 */
function formatDate(dateString) {
    if (!dateString) return 'Not specified';

    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

/**
 * Initialize Google Maps buttons (placeholder functionality)
 */
function initializeMapButtons() {
    const openGoogleMapsBtn = document.getElementById('open-google-maps');
    const getDirectionsBtn = document.getElementById('get-directions');

    if (openGoogleMapsBtn) {
        openGoogleMapsBtn.addEventListener('click', function() {
            alert('In a real implementation, this would open Google Maps with our location.');
        });
    }

    if (getDirectionsBtn) {
        getDirectionsBtn.addEventListener('click', function() {
            alert('In a real implementation, this would get directions to our location.');
        });
    }
}

// Call additional initialization functions
setTimeout(() => {
    initializeMapButtons();
}, 100);
