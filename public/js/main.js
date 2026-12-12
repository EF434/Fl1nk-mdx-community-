// Page buttons on nav bar
const feed_button = document.getElementById('nav-feed');
const program_button = document.getElementById('nav-program');
const post_button = document.getElementById('nav-create-post');
const resources_button = document.getElementById('nav-campus-resources');

// Page sections
const home_page = document.getElementById('home');
const feed_page = document.getElementById('feed');
const program_page = document.getElementById('program');
const post_page = document.getElementById('create-post');

// home page and login/register page switching logic
const form_checkbox = document.getElementById("checkbox");
const home_view = document.getElementById('home-view');
const login_register_page = document.getElementById('auth-page');
const profile_setup_page = document.getElementById('profile-page');
const backHomeButtons = document.querySelectorAll('.back-home');
const navButtons = document.querySelectorAll(".nav-links button");



const communityPage = document.getElementById('community-section');
const backToCommunities = document.getElementById('back-to-communites');
let pages = document.querySelectorAll('.page');

function switch_page(page_id){

    for (const page of pages) {
        page.hidden = page.id !== page_id;
    }

    feed_button.classList.toggle('active', page_id === 'feed');
    program_button.classList.toggle('active', page_id === 'program');
    post_button.classList.toggle('active', page_id === 'create-post');
    resources_button.classList.toggle('active', page_id === 'campus-resources');

    const isHome = page_id === "home";

    document.querySelector(".nav-links").hidden = !isHome;
    const backHomeButton = document.getElementById("back-home-button");
    if (backHomeButton) {
        backHomeButton.hidden = isHome;
    }
    

    for (const button of navButtons) {
        button.classList.toggle("active", button.dataset.page === page_id);
    }
}

// switch the pages
feed_button.addEventListener('click', () => 
    switch_page('feed'));
program_button.addEventListener('click', () => 
    switch_page('program'));
post_button.addEventListener('click', () => 
    switch_page('create-post'));
resources_button.addEventListener('click', () => 
    switch_page('campus-resources'));

switch_page('home');


backHomeButtons.forEach(function (button) {
    button.addEventListener('click', function () {
        login_register_page.hidden = true;
        profile_setup_page.hidden = true;
        home_view.hidden = false;
        switch_page('home');
    });
});

document.getElementById("show-signup").onclick = function () {
    form_checkbox.checked = false;
};

document.getElementById("show-login").onclick = function () {
    form_checkbox.checked = true;
};

const community_tabs = document.querySelectorAll('.community-tabs button');

community_tabs.forEach(button => {
    button.addEventListener('click', () => {
        community_tabs.forEach(tab => tab.classList.remove('active'));

        button.classList.add('active');
    });
});



const feedTabs = document.querySelectorAll(".feed-tabs .feed-tab");

feedTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
        feedTabs.forEach(function (otherTab) {
            otherTab.classList.remove("active");
        });

        tab.classList.add("active");
    });
});




// ////////////// 
const postPopup = document.getElementById("post-popup");
const createPostButton = document.getElementById("create-post-button");
const cancelPostButton = document.getElementById("cancel-post");
const postForm = document.getElementById("post-card");
const mediaInput = document.getElementById('post-media');
const linkInput = document.getElementById('post-link');
const linkField = document.getElementById('post-link-field');

let attachmentStatus = document.getElementById('post-attachment-status');

if (!attachmentStatus) {
    attachmentStatus = document.createElement('p');
    attachmentStatus.id = 'post-attachment-status';
    attachmentStatus.setAttribute('role', 'status');
    attachmentStatus.hidden = true;
    mediaInput.after(attachmentStatus);
}

mediaInput.addEventListener('change', () => {
    const file = mediaInput.files[0];

    attachmentStatus.hidden = !file;
    attachmentStatus.textContent = file
        ? `Attached successfully: ${file.name}`
        : '';
});

document.getElementById('post-media-button').addEventListener('click', () => {
    mediaInput.click();
});

document.getElementById('post-link-button').addEventListener('click', () => {
    linkField.hidden = false;
    linkInput.focus();
});

postForm.addEventListener('reset', () => {
    linkField.hidden = true;
    attachmentStatus.hidden = true;
    attachmentStatus.textContent = '';
});

createPostButton.addEventListener("click", function () {
    postPopup.hidden = false;
    postForm.querySelector("select").focus();
});

cancelPostButton.addEventListener("click", function () {
    postForm.reset();
    postPopup.hidden = true;
    createPostButton.focus();
});


const viewCommunityButtons = document.querySelectorAll('.view-community');

viewCommunityButtons.forEach(function (button) {
    button.addEventListener('click', function () {
        // Find the community card that contains the clicked View button.
        const card = button.closest('.community-item');


        document.getElementById('community-category').textContent =
            card.querySelector('.community-category').textContent;

        document.getElementById('community-members').textContent =
            card.querySelector('.community-bottom span').textContent;


        const cardImage = card.querySelector('.community-banner img');
        const bannerImage = document.getElementById('community-page-img');
        bannerImage.src = cardImage.src;
        bannerImage.alt = cardImage.alt;

        document.getElementById('community-discussions').textContent =
            'No discussions yet.';

        switch_page(communityPage.id);
    });
});

backToCommunities.addEventListener('click', function () {
    switch_page('feed');
});


const publishedPosts = document.getElementById('publish-post');
const postFeedback = document.getElementById('post-feedback');
const communitySelect = document.getElementById('post-community');
const cardLayout = document.querySelector('#post-card-layout .publish-post-card');

async function loadPosts() {
    try {
        const response = await fetch('/M01041173/contents');

        if (!response.ok) {
            throw new Error('Could not load posts.');
        }

        const posts = await response.json();
        const communityOptions = Array.from(communitySelect.options);
        publishedPosts.textContent = '';

        for (const post of posts) {
            const card = cardLayout.cloneNode(true);
            const community = communityOptions.find(
                (option) => option.value === post.community
            );

            let communityName = 'General discussion';
            if (community) {
                communityName = community.textContent.trim();
            }

            card.querySelector('.post-community-option').textContent = communityName;
            card.querySelector('.post-question').textContent = post.question;
            card.querySelector('.post-description').textContent = post.description ?? '';

            if (post.media) {
                let selector = '.post-video';

                if (post.media.kind === 'image') {
                    selector = '.post-image';
                }

                const media = card.querySelector(selector);
                media.src = post.media.url;
                media.hidden = false;
            }

            if (post.link) {
                const link = card.querySelector('.post-link');
                link.href = post.link;
                link.textContent = post.link;
                link.hidden = false;
            }

            publishedPosts.appendChild(card);
        }
    } catch (error) {
        publishedPosts.textContent = 'Could not load posts.';
    }
}

postForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    postFeedback.textContent = '';

    const post = {
        community: communitySelect.value,
        question: document.getElementById('post-question').value.trim(),
        description: document.getElementById('post-description').value,
        link: linkInput.value.trim()
    };

    if (!post.question) {
        postFeedback.textContent = 'Please enter a question.';
        return;
    }

    try {
        const file = mediaInput.files[0];

        if (file) {
            const formData = new FormData();
            formData.append('media', file);

            const uploadResponse = await fetch('/M01041173/upload', {
                method: 'POST',
                body: formData
            });

            const uploadResult = await uploadResponse.json().catch(() => null);

            if (!uploadResponse.ok || !uploadResult?.url) {
                postFeedback.textContent = uploadResult?.error
                    ?? `Attachment upload failed (HTTP ${uploadResponse.status}).`;
                return;
            }

            post.mediaUrl = uploadResult.url;
        }

        const response = await fetch('/M01041173/contents', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(post)
        });

        if (!response.ok) {
            const result = await response.json().catch(() => null);
            postFeedback.textContent = result?.error
                ?? `Saving the post failed (HTTP ${response.status}).`;
            return;
        }

        postForm.reset();
        postPopup.hidden = true;
        await loadPosts();
    } catch {
        postFeedback.textContent = 'Could not publish the post. Please try again.';
    }
});


const registerForm = document.getElementById('register-form');
const registerFeedback = document.getElementById('success-message');

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    registerFeedback.textContent = '';
    registerForm.querySelectorAll('.error-message').forEach((message) => {
        message.textContent = '';
    });

    const user = {
        name: document.getElementById('fullname').value.trim(),
        username: document.getElementById('register-username').value.trim(),
        email: document.getElementById('email').value.trim().toLowerCase(),
        password: document.getElementById('password').value,
        dob: document.getElementById('user_dob').value,
        phone: document.getElementById('phone-number').value.replace(/\s/g, '')
    };

    const confirmPassword = document.getElementById('confirm-password').value;
    const today = new Date().toISOString().slice(0, 10);
    let valid = true;

    function showError(id, message) {
        document.getElementById(id).textContent = message;
        valid = false;
    }

    if (!/^[a-zA-Z\s'-]+$/.test(user.name)) {
        showError('user-name-error', 'Enter a valid full name.');
    }

    if (!/^[a-zA-Z0-9_]{3,10}$/.test(user.username)) {
        showError('username-error', 'Use 3–10 letters, numbers, or underscores.');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
        showError('email-error', 'Enter a valid email address.');
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{6,}$/.test(user.password)) {
        showError('password-error', 'Use 6+ characters with a capital letter, a lowercase letter, and a number.');
    }

    if (!confirmPassword || confirmPassword !== user.password) {
        showError('confirm-password-error', 'Re-enter the same password.');
    }

    if (!/^\+9715\d{8}$/.test(user.phone)) {
        showError('number-error', 'Enter a UAE mobile number like +971500000000.');
    }

    if (!user.dob || user.dob >= today) {
        showError('dob-error', 'Enter a date of birth in the past.');
    }

    if (!valid) {
        return;
    }

    

    try {

        const photo = document.getElementById('profile-image').files[0];

        if (photo) {
            if (!photo.type.startsWith('image/')) {
                showError('profile-pic-error', 'Choose an image for your profile picture.');
                return;
            }

            const formData = new FormData();
            formData.append('media', photo);

            const uploadResponse = await fetch('/M01041173/upload', {
                method: 'POST',
                body: formData
            });

            const uploadResult = await uploadResponse.json();

            if (!uploadResponse.ok) {
                showError('profile-pic-error', uploadResult.error);
                return;
            }

            user.profileImageUrl = uploadResult.url;
        }

        const response = await fetch('/M01041173/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(user)
        });

        const result = await response.json();

        if (response.status === 409) {
            showError('email-error', result.error);
            return;
        }

        registerFeedback.textContent = result.error ?? result.message;

        if (response.ok) {
            registerForm.reset();
            showProfileSetup();
        }
    } catch {
        registerFeedback.textContent = 'Could not register. Please try again.';
    }
});

document.getElementById('login-form').addEventListener('submit', async (event) => {
event.preventDefault();

const feedback = document.getElementById('loginFeedback');
const credentials = {
    email: document.getElementById('loginEmail').value,
    password: document.getElementById('login-password').value
};

try {
    const response = await fetch('/M01041173/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
    });

    const result = await response.json();

    if (result.needsProfileSetup) {
        showProfileSetup();
        return;
    }

    feedback.textContent = result.error ?? result.message;

    if (response.ok) {
        showSignedInView(true);
    }
} catch {
    feedback.textContent = 'Could not log in. Please try again.';
}

});



function showSignedInView(signedIn) {
home_view.hidden = !signedIn;
login_register_page.hidden = signedIn;
profile_setup_page.hidden = true;

if (signedIn) {
    switch_page('home');
    loadPosts();
}

}

function showProfileSetup() {
home_view.hidden = true;
login_register_page.hidden = true;
profile_setup_page.hidden = false;
}

async function checkLogin() {
try {
const response = await fetch('/M01041173/login');

    if (!response.ok) {
        throw new Error('Could not check login status.');
    }

    const result = await response.json();

    if (result.needsProfileSetup) {
        showProfileSetup();
        return;
    }

    showSignedInView(result.loggedIn);
} catch {
    showSignedInView(false);
}

}

document.getElementById('logout-button').addEventListener('click', async () => {
const feedback = document.getElementById('logout-feedback');
feedback.textContent = '';

try {
    const response = await fetch('/M01041173/login', {
        method: 'DELETE'
    });

    if (!response.ok) {
        throw new Error('Could not log out.');
    }

    document.getElementById('login-form').reset();
    document.getElementById('loginFeedback').textContent = '';
    form_checkbox.checked = true;
    showSignedInView(false);
} catch {
    feedback.textContent = 'Could not log out. Please try again.';
}

});

checkLogin();

document.getElementById('profile-setup-form').addEventListener('submit', async (event) => {
event.preventDefault();

const form = event.currentTarget;
const fields = new FormData(form);
const feedback = document.getElementById('profile-feedback');

const profile = {
    programme: fields.get('programme'),
    year: fields.get('year'),
    campus: fields.get('campus'),
    interests: fields.getAll('hobbies'),
    about: fields.get('about').trim()
};

try {
    const response = await fetch('/M01041173/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
    });

    const result = await response.json();

    if (!response.ok) {
        feedback.textContent = result.error;
        return;
    }

    form.reset();
    feedback.textContent = '';
    form_checkbox.checked = true;
    showSignedInView(false);
    document.getElementById('loginFeedback').textContent = result.message;
    
} catch {
    feedback.textContent = 'Could not save your profile. Try again.';
}

});