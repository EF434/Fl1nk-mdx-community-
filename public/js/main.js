
// Page sections
const program_page = document.getElementById('program');
const post_page = document.getElementById('create-post');

// home page and login/register page switching logic
const form_checkbox = document.getElementById("checkbox");
const home_view = document.getElementById('home-view');
const login_register_page = document.getElementById('auth-page');
const profile_setup_page = document.getElementById('profile-page');
const back_home_buttons = document.querySelectorAll('.back-home');
const navbar_buttons = document.querySelectorAll("nav button[data-page]");

// community page logic
const community_page = document.getElementById('community-section');
const back_to_communities = document.getElementById('back-to-communites');
let pages = document.querySelectorAll('.page');
const signup_button = document.getElementById("show-signup");
const login_button = document.getElementById("show-login");

// community content
const community_image = document.getElementById("community-page-img");
const community_category = document.getElementById("community-category");
const community_members = document.getElementById("community-members");

// Get feed tabs
const feedTabs = document.querySelectorAll(".feed-tabs .feed-tab");

// Get create post elements
const post_popup = document.getElementById("post-popup");
const create_post_button = document.getElementById("create-post-button");
const cancel_post_button = document.getElementById("cancel-post");
const post_form = document.getElementById("post-card");
const media_input_button = document.getElementById("post-media");

// community cards and filters
const community_grid = document.querySelector('.communities-grid');
const community_form = document.querySelector('.community-bar');
const community_search = document.getElementById('community-search');
const category_filter = document.getElementById('category-filter');

// community tabs and details
const joined_tab = document.getElementById('joined-count');
const discover_tab = document.getElementById('discover-count');
const discussion_button = document.getElementById('discussion-button');
const discussion_posts = document.getElementById('discussion-posts');
const community_title = document.getElementById('community-title');
const join_or_leave_button = document.getElementById('membership-button');
const community_status = document.getElementById('membership-status');

// community dropdowns
const post_community = document.getElementById('post-community');
const feed_community = document.getElementById('feed-comunity');

// get profile info and registertaion
const profile_form = document.getElementById("profile-setup-form");

// Get profile elements
const profileButton = document.getElementById("profile-button");
const profileDropdown = document.getElementById("profile-dropdown");
const viewMyProfile = document.getElementById("view-user-profile");
const classmateList = document.querySelector(".student-cards");
const profileBackButton = document.getElementById("back-to-classmates");

// Get post elements
const publishedPosts = document.getElementById("publish-post");
const postFeedback = document.getElementById("post-feedback");
const postSearch = document.getElementById("post-search");
const cardLayout = document.querySelector("#post-card-layout .publish-post-card");

// Get profile posts
const myPosts = document.getElementById("my-posts");
const noPosts = document.getElementById("stu-no-posts");

// Store post information
let discussionCode = "";
let feedView = "all";
let latestRequest = 0;

// Store student information
let signedInStudent = null;
let profileReturnPage = "home";

function switch_page(page_id){

    // hide all the pages
    for (const page of pages) {
        page.hidden = page.id !== page_id;
    }

    // display the selected tab affect
    for (const button of navbar_buttons) {
        button.classList.toggle("active", button.dataset.page === page_id);
    }

    // display content based on selected page
    if (page_id === 'feed') {
        active_community = null; 
        load_communities();
    }
    else if (page_id === 'community-section') {
        show_community_info();
        loadPosts('discussion');
    }
    
    else if (page_id === "create-post") {
        loadPosts();
    }

    else if (page_id === "program") {
        search_users();
    }

    document.querySelector(".nav-links").hidden = page_id !== "home";
}

// switch the pages when the button is clicked
for (const button of navbar_buttons) {

    button.onclick = function () {
        switch_page(button.dataset.page);
    };
}

// // back to home button
// for (const button of back_home_buttons) {

//     button.onclick = function () {
//         login_register_page.hidden = true;
//         profile_setup_page.hidden = true;
//         home_view.hidden = false;
//         switch_page('home');
//     };
// }

///////////////////////////////////
// SignUp page Logic
////////////////////////////////////
// Login and signup switching logic
signup_button.onclick = function () {
    form_checkbox.checked = false;
};

login_button.onclick = function () {
    form_checkbox.checked = true;
};

//////////////////////////////
//  Community Posting logic
/////////////////////////////

// open and create a post 
create_post_button.onclick = function () {
    postFeedback.textContent = "";
    discussionCode = "";
    post_community.disabled = false;
    post_community.value = feed_community.value;
    post_popup.hidden = false;
};

// close the post
cancel_post_button.onclick = function () {
    post_popup.hidden = true;
    post_community.disabled = false;
    discussionCode = "";
};

///////////////////////////////////
//  Save and load Commnuity Info
///////////////////////////////////
// get the community information
let communities = [];
let active_community = null;
let joined_only = false;


// get the communites from the server
// Get community membership information
async function load_communities() {

    const response = await fetch("/M01041173/communities");

    if (!response.ok) {
        community_status.textContent = "Could not load communities.";
        return;
    }

    communities = await response.json();

    // Get community information from HTML
    for (const item of communities) {

        const card = community_grid.querySelector('[data-code="' + item.code + '"]');

        if (!card) {
            continue;
        }

        item.card = card;
        item.name = card.querySelector("h3").textContent;
        item.description = card.querySelector("p").textContent;
        item.category = card.querySelector(".community-category").textContent;
        item.bannerImage = card.querySelector("img").src;

        // Display member count
        card.querySelector(".member-count").textContent = item.memberCount;

        // Join or leave community
        const button = card.querySelector(".join-community");
        join_leave_community(button, item);

        // View community
        card.querySelector(".view-community").onclick = function () {
            active_community = item;
            switch_page("community-section");
        };

        // Update community details after joining or leaving
        if (active_community) {
            if (active_community.code === item.code) {
                active_community = item;
                show_community_info();
            }
        }
    }

    display_communities();
}


// Search and filter communities
function display_communities() {

    const search = community_search.value.toLowerCase().trim();
    const category = category_filter.value;

    // Display selected tab
    joined_tab.classList.toggle("active", joined_only);
    discover_tab.classList.toggle("active", !joined_only);

    // Loop through communities
    for (const item of communities) {

        const card = item.card;

        if (!card) {
            continue;
        }

        // Display joined or available communities
        card.hidden = item.joined !== joined_only;

        // Search communities
        const text = item.name + " " + item.description;

        if (!text.toLowerCase().includes(search)) {
            card.hidden = true;
        }

        // Filter by category
        if (category) {
            if (item.category !== category) {
                card.hidden = true;
            }
        }
    }
}

function join_leave_community(button, item) {
    let request_method;

    // check if student already joined the community
    if (item.joined) {
        button.textContent = "Leave community";
        button.classList.add("joined");
        request_method = "DELETE";
    }
    else {
        button.textContent = "Join community";
        button.classList.remove("joined");
        request_method = "POST";
    }

    // join or leave community button 
    button.onclick = async function () {

        // create the url
        const url = "/M01041173/communities/" + item.code + "/members";
        const response = await fetch(url, {method: request_method}); // send request to server

        // reload after sucessful update
        if (response.ok) {
            await load_communities();
        }
        else {
            community_status.textContent = "Could not update membership.";
        }
    };
}

function show_community_info() {

    // display community name and banner
    community_title.textContent = active_community.name;
    community_image.src = active_community.bannerImage;
    community_image.alt = active_community.name;

    // display community category and count
    community_category.textContent = active_community.category;
    community_members.textContent = active_community.memberCount;

    // update the button based on its status
    join_leave_community(join_or_leave_button, active_community);
}

// Search and filter communities
community_search.oninput = display_communities;
category_filter.onchange = display_communities;

// Prevent page refresh
community_form.onsubmit = function (event) {
    event.preventDefault();
};

// reset the community filters
community_form.onreset = function () {
    community_search.value = "";
    category_filter.value = "";

    display_communities();
};

// display the joined communities
joined_tab.onclick = function () {
    joined_only = true;
    display_communities();
};

// Display communites and retun back to page
discover_tab.onclick = function () {
    joined_only = false;
    display_communities();
};

back_to_communities.onclick = function () {
    switch_page("feed");
};


// Open create discussion form
discussion_button.onclick = function () {

    discussionCode = active_community.code;

    post_community.value = discussionCode;
    post_community.disabled = true;

    postFeedback.textContent = "";
    post_popup.hidden = false;
};


// Search posts
postSearch.oninput = function () {
    loadPosts();
};

// Display selected feed
function selectFeed(view) {

    feedView = view;

    feedTabs[0].classList.toggle("active", view === "following");
    feedTabs[1].classList.toggle("active", view === "all");
}

// Display posts from followed students
feedTabs[0].onclick = function () {
    selectFeed("following");
    loadPosts();
};

// Display all posts
feedTabs[1].onclick = function () {
    selectFeed("all");
    loadPosts();
};

// Filter posts by community
feed_community.onchange = function () {
    loadPosts();
};

// Display post information
function createPostCard(post, view, openComments) {

    const card = cardLayout.cloneNode(true);

    // Display author information
    if (post.author) {

        card.querySelector(".author-name").textContent = post.author.name;

        if (post.author.username) {
            card.querySelector(".author-handle").textContent =
                "@" + post.author.username;
        }

        if (post.author.profile_image) {
            card.querySelector(".author-photo").src = post.author.profile_image;
        }
    }

    // Display date and time
    const date = new Date(post.createdAt);

    card.querySelector("time").textContent = date.toLocaleString("en-GB");

    // Display community name
    let community_name = post.community;

    for (const option of post_community.options) {

        if (option.value === post.community) {
            community_name = option.textContent.trim();
            break;
        }
    }

    card.querySelector(".post-community-option").textContent = community_name;

    card.querySelector(".post-question").textContent = post.question;
    card.querySelector(".post-description").textContent = post.description;

    // Display uploaded media
    if (post.media) {
        display_media(card, post.media);
    }

    // Display post buttons and comments
    follow_author(card, post, view);
    like_post(card, post, view);
    display_comments(card, post, openComments);
    add_comment(card, post, view);

    return card;
}

// Display uploaded photos and videos
function display_media(card, media) {

    let file;

    if (media.kind === "image") {
        file = card.querySelector(".post-image");
    }
    else {
        file = card.querySelector(".post-video");
    }

    file.src = media.url;
    file.hidden = false;
}

// Follow or unfollow post author
function follow_author(card, post, view) {

    const button = card.querySelector(".follow-author");

    // Hide follow button on own posts
    if (post.mine) {
        button.hidden = true;
        return;
    }

    // Hide follow button on student profile
    if (view === "student") {
        button.hidden = true;
        return;
    }

    if (!post.author) {
        button.hidden = true;
        return;
    }

    let request_method = "POST";

    // Check following status
    if (post.following) {
        button.textContent = "Unfollow";
        request_method = "DELETE";
    }

    // Follow or unfollow student
    button.onclick = function () {

        const url = "/M01041173/following/" + post.userId;

        update_post(card, post, view, url, request_method);
    };
}

// Like or unlike a post
function like_post(card, post, view) {

    const button = card.querySelector(".like-post");

    // Display number of likes
    card.querySelector(".like-count").textContent = post.likeCount;

    let request_method = "POST";

    // Check if student already liked the post
    if (post.liked) {

        button.classList.add("liked");
        card.querySelector(".like-label").textContent = "Liked";

        request_method = "DELETE";
    }

    // Like or unlike post
    button.onclick = function () {

        const url = "/M01041173/contents/" + post._id + "/likes";

        update_post(card, post, view, url, request_method);
    };
}

// Display post comments
function display_comments(card, post, openComments) {

    const comments = card.querySelector(".post-comments");
    const button = card.querySelector(".show-comments");
    const list = card.querySelector(".comment-list");
    const template = document.getElementById("comment-template");

    // Display comment count
    card.querySelector(".comment-count").textContent = post.comments.length;

    comments.hidden = !openComments;

    // Show or hide comments
    button.onclick = function () {
        comments.hidden = !comments.hidden;
    };

    // Display each comment
    for (const comment of post.comments) {

        const item = template.content.firstElementChild.cloneNode(true);

        item.querySelector(".comment-name").textContent = comment.name;
        item.querySelector(".comment-text").textContent = comment.text;

        list.appendChild(item);
    }
}

// Add a comment
function add_comment(card, post, view) {

    const form = card.querySelector(".comment-form");

    form.onsubmit = function (event) {

        event.preventDefault();

        const text = form.querySelector("input").value.trim();

        if (text === "") {
            return;
        }

        const comment = {
            text: text
        };

        const url = "/M01041173/contents/" + post._id + "/comments";

        update_post(card, post, view, url, "POST", comment);
    };
}

// Send updates to the server
async function update_post(card, post, view, url, method, data) {

    const feedback = card.querySelector(".post-error");

    const options = {
        method: method
    };

    // Send comment information
    if (data) {
        options.headers = {"Content-Type": "application/json"};
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(url, options);

        if (!response.ok) {
            feedback.textContent = "Could not update post.";
            return;
        }

        // Reload posts
        const comments = card.querySelector(".post-comments");

        if (comments.hidden) {
            loadPosts(view);
        }
        else {
            loadPosts(view, post._id);
        }

    } catch (error) {
        feedback.textContent = "Could not connect to the server.";
    }
}

// Get filters for displaying posts
function post_filters(view) {

    const filters = new URLSearchParams();

    filters.set("view", view);

    // Display selected student's posts
    if (view === "student") {
        filters.set("studentId", selectedStudent);
    }

    // Display community discussions
    else if (view === "discussion") {
        filters.set("view", "all");
        filters.set("community", active_community.code);
    }

    // Search and filter feed posts
    else if (view !== "mine") {

        const search = postSearch.value.trim();

        if (search) {
            filters.set("q", search);
        }

        if (feed_community.value !== "all") {
            filters.set("community", feed_community.value);
        }
    }

    return filters;
}

// Get posts from the server
async function loadPosts(view = feedView, openId = null) {

    let list = publishedPosts;

    // Select where to display posts
    if (view === "mine") {
        list = myPosts;
    }

    if (view === "student") {
        list = myPosts;
    }

    if (view === "discussion") {
        list = discussion_posts;
    }

    const filters = post_filters(view);

    latestRequest++;
    const request = latestRequest;

    try {
        const response = await fetch("/M01041173/contents?" + filters);

        const posts = await response.json();

        if (request !== latestRequest) {
            return;
        }

        if (!response.ok) {
            list.textContent = "Could not load posts.";
            return;
        }

        // Clear previous posts
        list.replaceChildren();

        // Check if student has any posts
        if (list === myPosts) {
            noPosts.hidden = posts.length > 0;
        }

        // Display posts
        for (const post of posts) {

            const card = createPostCard(post, view, post._id === openId);

            list.appendChild(card);
        }

    } catch (error) {
        if (request === latestRequest) {
            list.textContent = "Could not load posts.";
        }
    }
}



// Put the file in FormData and send it to Express
async function uploadMedia(file) {
    const formData = new FormData();
    formData.append('media', file);

    const response = await fetch('/M01041173/upload', {
        method: 'POST',
        body: formData
    });

    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.error);
    }
    return result.url;
}

post_form.addEventListener('submit', async (event) => {
    event.preventDefault();
    postFeedback.textContent = '';

    const post = {
        community: post_community.value,
        question: document.getElementById('post-question').value.trim(),
        description: document.getElementById('post-description').value,
    };

    if (!post.question) {
        postFeedback.textContent = 'Please enter a question.';
        return;
    }

    const submit = post_form.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    cancel_post_button.disabled = true;
    postFeedback.textContent = 'Publishing...';
    try {
        const file = media_input_button.files[0];

        if (file) {
            try {
                post.mediaUrl = await uploadMedia(file);
            } catch (error) {
                postFeedback.textContent = error.message;
                return;
            }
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

        post_form.reset();
        post_popup.hidden = true;
        post_community  .disabled = false;
        if (discussionCode) {
            discussionCode = '';
            await loadPosts('discussion');
        } else {
            postSearch.value = '';
            selectFeed('all');
            feed_community.value = 'all';
            await loadPosts();
        }
    } catch {
        postFeedback.textContent = 'Could not publish the post. Please try again.';
    } finally {
        submit.disabled = false;
        cancel_post_button.disabled = false;
    }
});


const registerForm = document.getElementById('register-form');
const registerFeedback = document.getElementById('success-message');
let registration_data;
const registrationPhoto = document.getElementById('profile-image');
const backToRegistration = document.getElementById('back-to-registration');
const profileFeedback = document.getElementById('profile-feedback');
let previewUrl;

function previewPhoto() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    const photo = registrationPhoto.files[0];
    let image = '/images/default_pic.png';
    if (photo) {
        if (photo.type.startsWith('image/')) {
            previewUrl = URL.createObjectURL(photo);
            image = previewUrl;
        }
    }
    document.getElementById('profile-pic').src = image;
    document.getElementById('user-pic').src = image;
}

registrationPhoto.onchange = previewPhoto;
backToRegistration.onclick = function () {
    registration_data = null;
    profileFeedback.textContent = '';
    profile_setup_page.hidden = true;
    login_register_page.hidden = false;
    form_checkbox.checked = false;
};

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();


    const user = {
        name: document.getElementById('fullname').value.trim(),
        username: document.getElementById('register-username').value.trim(),
        email: document.getElementById('email').value.trim().toLowerCase(),
        password: document.getElementById('password').value,
        dob: document.getElementById('user_dob').value,
        phone: document.getElementById('phone-number').value.replace(/\s/g, '')
    };

    const confirmPassword = document.getElementById('confirm-password').value;

    // Check if passwords match
    if (confirmPassword !== user.password) {
        registerFeedback.textContent = "Passwords do not match.";
        return;
    }
    // Store registration details temporarily
    registration_data = user;
    profileFeedback.textContent = '';
    document.getElementById('username').textContent = user.username;

    // Display complete profile page
    showProfileSetup();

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

        feedback.textContent = result.error ?? '';

        if (response.ok) {
            showSignedInView(true);
        }
    } catch {
        feedback.textContent = 'Could not log in. Please try again.';
    }

});

// Display pages based on login status
function showSignedInView(signedIn) {

    home_view.hidden = !signedIn;
    login_register_page.hidden = signedIn;
    profile_setup_page.hidden = true;

    // Display homepage after login
    if (signedIn) {
        switch_page("home");
        load_user_profile();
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


    if (profile_setup_page.hidden) showSignedInView(result.loggedIn);
} catch {
    showSignedInView(false);
}

}

// Logout student
document.getElementById("logout-button").onclick = async function () {

    const response = await fetch("/M01041173/login", {method: "DELETE"});

    if (response.ok) {

        signedInStudent = null;
        profileDropdown.hidden = true;
        post_popup.hidden = true;
        post_form.reset();

        document.getElementById("login-form").reset();

        form_checkbox.checked = true;
        showSignedInView(false);
    }
    else {
        document.getElementById("logout-feedback").textContent =
            "Could not log out.";
    }
};

// Display logged in student information
function setSignedInStudent(student) {

    signedInStudent = student;

    document.getElementById("profile-username").textContent = student.username;
    document.getElementById("user-picture").src = student.photo;
    document.getElementById("logged-in-user").hidden = false;
}

// Display student profile
function showStudentProfile(student) {

    // Display student information
    document.getElementById("stu-profile-pic").src = student.photo;
    document.getElementById("stu-profile-name").textContent = student.name;
    document.getElementById("stu-profile-programme").textContent = student.programme;
    document.getElementById("stu-profile-year-campus").textContent = student.yearCampus;
    document.getElementById("student-bio").textContent = student.bio;

    // Display student interests
    document.getElementById("student-interests").textContent = student.interests;

    // Open profile page
    switch_page("student-profile");
}


// Get student information for profile and classmates
function studentDetails(user) {

    const profile = user.profile;

    return {
        id: user._id,
        following: user.following,
        name: user.name,
        username: user.username,
        photo: user.profile_image,
        programme: profile.programme,
        yearCampus: profile.year + " - " + profile.campus,
        bio: profile.about,
        interests: profile.interests
    };
}

// Get the logged in student's details from Express
async function load_user_profile() {
    const feedback = document.getElementById('logout-feedback');
    feedback.textContent = '';

    try {
        const response = await fetch('/M01041173/profile');
        const user = await response.json();
        if (home_view.hidden) return;
        if (!response.ok) {
            feedback.textContent = user.error;
            return;
        }

        setSignedInStudent(studentDetails(user));
    } catch (error) {
        feedback.textContent = 'Could not load your profile. Please refresh.';
    }
}

// Open or close profile dropdown
profileButton.onclick = function () {
    profileDropdown.hidden = !profileDropdown.hidden;
};

// Show the signed-in student's profile.
viewMyProfile.addEventListener('click', function () {
    if (!signedInStudent) return;

    const currentPage = document.querySelector('#home-view .page:not([hidden])');

    if (currentPage) {
        if (currentPage.id !== 'student-profile') profileReturnPage = currentPage.id;
    }

    profileDropdown.hidden = true;
    profileBackButton.textContent = 'Back';
    document.getElementById('follow-profile').hidden = true;

    selectedStudent = null;
    showStudentProfile(signedInStudent);
    myPosts.replaceChildren();
    noPosts.hidden = true;
    loadPosts('mine');
});

// Use the same programme, campus and interest values as the registration form
const studentFilters = document.getElementById('classmate-filters');
const studentSearch = document.getElementById('student-search');
const studentCount = document.getElementById('students-count');
const studentTemplate = document.getElementById('complete-student-card');
const followProfile = document.getElementById('follow-profile');
let selectedStudent = null;
let appliedFilters = new URLSearchParams();

function copyOptions(source, target) {
    const options = document.getElementById(source).options;
    for (let i = 1; i < options.length; i++) {
        const option = options[i];
        document.getElementById(target).add(new Option(option.textContent.trim(), option.value));
    }
}

copyOptions('students-program', 'filter-programme');
copyOptions('student-campus', 'filter-campus');

for (const input of document.querySelectorAll('#profile-setup-form input[name="hobbies"]')) {
    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.name = 'interest';
    check.value = input.value;
    label.append(check, ' ' + input.parentElement.textContent.trim());
    document.getElementById('filter-interests').appendChild(label);
}

// Apply student filters
studentFilters.onsubmit = function (event) {

    event.preventDefault();

    appliedFilters = new URLSearchParams(new FormData(studentFilters));

    search_users();
};

// Reset student filters
studentFilters.onreset = function () {

    studentSearch.value = "";
    appliedFilters = new URLSearchParams();

    search_users();
};

// Search students as the user types
studentSearch.oninput = search_users;

// Search and filter classmates
async function search_users() {

    const filters = new URLSearchParams(appliedFilters);

    filters.set("q", studentSearch.value.trim());

    // Get students from the server
    const response = await fetch("/M01041173/users?" + filters);
    const students = await response.json();

    if (!response.ok) {
        studentCount.textContent = "Could not load classmates.";
        return;
    }

    // Clear previous students
    classmateList.replaceChildren();

    // Display number of students
    studentCount.textContent = students.length + " students found";

    // Display student cards
    for (const user of students) {
        display_student(user);
    }
}

// Display student information
function display_student(user) {

    const student = studentDetails(user);

    const card = studentTemplate.content.firstElementChild.cloneNode(true);

    // Display student details
    card.querySelector("img").src = student.photo;
    card.querySelector("h3").textContent = student.name;
    card.querySelector(".student-handle").textContent = "@" + student.username;
    card.querySelector(".student-course").textContent = student.programme;
    card.querySelector(".student-location").textContent = student.yearCampus;
    card.querySelector(".stu-bio").textContent = student.bio;

    // Display interests
    card.querySelector(".hobbies").textContent = student.interests;

    // View student profile
    card.querySelector(".view-student-profile").onclick = function () {
        openStudent(student.id);
    };

    // Follow or unfollow student
    setFollowButton(card.querySelector(".follow-student"), student, studentCount);

    // Add student card to the page
    classmateList.appendChild(card);
}

// Reuse the same follow routes as the feed
function setFollowButton(button, student, feedback) {

    let request_method;

    // Check if the student is already followed
    if (student.following) {
        button.textContent = "Unfollow";
        request_method = "DELETE";
    }
    else {
        button.textContent = "Follow";
        request_method = "POST";
    }

    // Send request to the server
    button.onclick = async function () {

        const url = "/M01041173/following/" + student.id;

        const response = await fetch(url, {
            method: request_method
        });

        if (response.ok) {
            student.following = !student.following;
            setFollowButton(button, student, feedback);
        }
        else {
            feedback.hidden = false;
            feedback.textContent = "Could not update following.";
        }
    };
}

// Display selected student's profile
async function openStudent(id) {

    // Get student information from the server
    const response = await fetch("/M01041173/users/" + id);
    const user = await response.json();

    if (!response.ok) {
        studentCount.textContent = "Could not open this profile.";
        return;
    }

    // Store selected student information
    const student = studentDetails(user);
    selectedStudent = student.id;
    profileReturnPage = "program";

    // Display follow button
    followProfile.hidden = false;
    setFollowButton(followProfile, student, document.getElementById("stu-profile-status"));

    // Display student profile and posts
    showStudentProfile(student);
    myPosts.replaceChildren();
    noPosts.hidden = true;
    loadPosts("student");
}

// Return to previous page
profileBackButton.onclick = function () {
    myPosts.replaceChildren();
    switch_page(profileReturnPage);
};

// Check login status
checkLogin();


// complete the user profile
profile_form.onsubmit = function (event) {

    event.preventDefault();

    const fields = new FormData(profile_form);

    // Add profile information to registration data
    registration_data.profile = {
        programme: fields.get("programme"),
        year: fields.get("year"),
        campus: fields.get("campus"),
        interests: fields.getAll("hobbies"),
        about: fields.get("about")
    };

    register_user();
};

// Register user
async function register_user() {

    // Upload profile picture
    const photo = document.getElementById("profile-image").files[0];

    if (photo) {
        registration_data.profileImageUrl = await uploadMedia(photo);
    }

    // Send user details to the server
    const response = await fetch("/M01041173/users", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(registration_data)
    });

    const result = await response.json();

    // Display error message
    if (!response.ok) {
        profileFeedback.textContent = result.error;
        return;
    }

    // Clear forms
    registerForm.reset();
    profile_form.reset();
    registration_data = null;

    // Display login page
    form_checkbox.checked = true;
    showSignedInView(false);
}