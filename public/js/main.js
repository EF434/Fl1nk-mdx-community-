/////////////////////////////////////////////////
//              Section: Get HTML Elements
/////////////////////////////////////////////////

// get page navigation elements & login/register buttons
const form_checkbox = document.getElementById("checkbox");
const home_view = document.getElementById('home-view');
const login_register_page = document.getElementById('auth-page');
const profile_setup_page = document.getElementById('profile-page');
const navbar_buttons = document.querySelectorAll("nav button[data-page]");

const pages = document.querySelectorAll('.page');
const signup_button = document.getElementById("show-signup");
const login_button = document.getElementById("show-login");

// get community content elemts & posts elements
const community_image = document.getElementById("community-page-img");
const community_category = document.getElementById("community-category");
const community_members = document.getElementById("community-members");

const post_popup = document.getElementById("post-popup");
const create_post_button = document.getElementById("create-post-button");
const cancel_post_button = document.getElementById("cancel-post");
const post_form = document.getElementById("post-card");
const media_input_button = document.getElementById("post-media");
const following_posts_tab = document.getElementById("following-posts-tab");
const your_posts_tab = document.getElementById("your-posts-tab");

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
const post_search = document.getElementById("post-search");

// get the profile elements
const profile_form = document.getElementById("profile-setup-form");
const profileButton = document.getElementById("profile-button");
const profileDropdown = document.getElementById("profile-dropdown");
const view_your_profile = document.getElementById("view-user-profile");
const classmateList = document.querySelector(".student-cards");
const profile_status = document.getElementById("stu-profile-status");

// get the post elements
const published_posts = document.getElementById("publish-post");
const postFeedback = document.getElementById("post-feedback");
const cardLayout = document.querySelector("#post-card-layout .publish-post-card");

// get profile post elements
const myPosts = document.getElementById("my-posts");
const noPosts = document.getElementById("stu-no-posts");

// get the classmate page elements
const studentFilters = document.getElementById("classmate-filters");
const studentSearch = document.getElementById("student-search");
const studentCount = document.getElementById("students-count");
const studentTemplate = document.getElementById("complete-student-card");
const followProfile = document.getElementById("follow-profile");

// get the registration form elements
const registerForm = document.getElementById('register-form');
const registerFeedback = document.getElementById('success-message');
const profileFeedback = document.getElementById("profile-feedback");
const registration_photo = document.getElementById('profile-image');
const backToRegistration = document.getElementById('back-to-registration');

// notification feature elements
const notifications = document.getElementById("notifications");
const request_list = document.getElementById("request-list");
const request_template = document.getElementById("request-template");
const no_requests = document.getElementById("no-requests");

// get campus resources elements
const weather_temperature = document.getElementById("weather-temperature");
const weather_status = document.getElementById("weather-status");
const book_search = document.getElementById("book-search");
const search_book = document.querySelector(".search-book");
const book_results = document.getElementById("book-results");
const book_template = document.getElementById("book-template");
const recommend_books = document.getElementById("recommend-books");

// get elements for AI grammar feature
const improve_grammar = document.getElementById("improve-grammar");
const post_description = document.getElementById("post-description");

// declaring global variables
let selectedStudent = null;
let appliedFilters = new URLSearchParams();
let discussionCode = "";
let signedInStudent = null;
let registration_data;
let feed_view = "following";

// save the community names from dropdown
const community_names = {};
for (const option of post_community.options) {
    community_names[option.value] = option.text;
}

///////////////////////////
// Page Navigation section
///////////////////////////
function switch_page(page_id){

    // show the page name in the URL
    window.location.hash = page_id;

    // hide all the pages
    for (const page of pages) {
        page.hidden = page.id !== page_id;
    }

    // display the selected tab effect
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
        load_posts('discussion');
    }
    
    else if (page_id === "create-post") {
        load_posts();
    }

    else if (page_id === "program") {
        search_users();
    }

    else if (page_id === "campus-resources") {
        load_weather();
    }
    
}

// switch the pages when the button is clicked
for (const button of navbar_buttons) {

    button.onclick = function () {
        switch_page(button.dataset.page);
    };
}

// show the classmates and communities page
document.getElementById("find-classmates").onclick = function () {
    switch_page("program");
};

///////////////////////////////////
// SignUp page Logic
////////////////////////////////////

// login and signup switching logic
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


// showing posts from students user follow
following_posts_tab.onclick = function () {

    feed_view = "following";
    following_posts_tab.classList.add("active");
    your_posts_tab.classList.remove("active");

    load_posts();
};

// showing posts created by the logged in student
your_posts_tab.onclick = function () {

    feed_view = "your-posts";
    your_posts_tab.classList.add("active");
    following_posts_tab.classList.remove("active");

    load_posts();
};

///////////////////////////////////
//  Save and load Community Info
///////////////////////////////////

let communities = [];
let active_community = null;
let joined_only = false;


// function to get the communities from server
async function load_communities() {

    // sending request to server
    const response = await fetch("/M01041173/communities");

    if (!response.ok) {
        community_status.textContent = "Could not load communities.";
        return;
    }

    communities = await response.json();

    // loop throught the communities
    for (const item of communities) {

        // finding the matching communities
        const card = community_grid.querySelector('[data-code="' + item.code + '"]');

        if (!card) {
            continue;
        }

        // store the community info
        item.card = card;
        item.name = card.querySelector("h3").textContent;
        item.description = card.querySelector("p").textContent;
        item.category = card.querySelector(".community-category").textContent;
        item.bannerImage = card.querySelector("img").src;

        // display the member count
        card.querySelector(".member-count").textContent = item.memberCount;

        // update join or leave button
        const button = card.querySelector(".join-community");
        join_leave_community(button, item);

        card.querySelector(".view-community").onclick = function () {
            active_community = item;
            switch_page("community-section");
        };

        // updating community info after joining or leaving
        if (active_community) {
            if (active_community.code === item.code) {
                active_community = item;
                show_community_info();
            }
        }
    }

    // show the communities based on filter
    display_communities();
}


// Display communities based on filter
function display_communities() {

    // get the values
    const search = community_search.value.toLowerCase().trim();
    const category = category_filter.value;

    // show the selected tab
    joined_tab.classList.toggle("active", joined_only);
    discover_tab.classList.toggle("active", !joined_only);

    // loop over the communities
    for (const item of communities) {

        const card = item.card;

        if (!card) {
            continue;
        }

        // showing the joined or available communities
        card.hidden = item.joined !== joined_only;

        // searching community by name and description
        const text = item.name + " " + item.description;

        if (!text.toLowerCase().includes(search)) {
            card.hidden = true;
        }

        // filter communities by category
        if (category) {
            if (item.category !== category) {
                card.hidden = true;
            }
        }
    }
}

// function to join or leave a community
function join_leave_community(button, item) {

    // update community membership status
    button.classList.toggle("joined", item.joined);

    let request_method = "POST";

    if (item.joined) {
        request_method = "DELETE";
    }

    // join or leave community button
    button.onclick = async function () {

        // create the url and send to the server
        const url = "/M01041173/communities/" + item.code + "/members";
        const response = await fetch(url, {method: request_method}); 

        // reload after successful update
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

//////////////////////
// community filters
//////////////////////

// search and filter the  communities
community_search.oninput = display_communities;
category_filter.onchange = display_communities;

// prevent page refresh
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

// show available communites
discover_tab.onclick = function () {
    joined_only = false;
    display_communities();
};

/////////////////////////
// community discussion
/////////////////////////


// open and create discussion form
discussion_button.onclick = function () {


    discussionCode = active_community.code;
    post_community.value = discussionCode;
    post_community.disabled = true;

    postFeedback.textContent = "";
    post_popup.hidden = false;
};

// filter posts based on community
feed_community.onchange = function () {
    load_posts();
};

// searching the posts
post_search.oninput = function () {
    load_posts();
};

// show the post content
function create_post_card(post, view) {

    // get the post card from html
    const card = cardLayout.cloneNode(true);
    const author = post.author;

    // display the author information
    if (author) {
        card.querySelector(".author-name").textContent = author.name;
        card.querySelector(".author-handle").textContent = author.username;

        if (author.profile_image) {
            card.querySelector(".author-photo").src = author.profile_image;
        }
    }

    // show the post date and time
    const date = new Date(post.createdAt);
    card.querySelector("time").dateTime = date.toISOString();
    card.querySelector("time").textContent = date.toLocaleString("en-GB");

    // show the post details
    card.querySelector(".post-community-option").textContent = community_names[post.community];
    card.querySelector(".post-question").textContent = post.question;
    card.querySelector(".post-description").textContent = post.description;

    // show an image or video
    if (post.media) {
        display_media(card, post.media);
    }

    // show likes and comments
    like_post(card, post, view);
    display_comments(card, post);
    add_comment(card, post, view);

    return card;
}
// show the uploaded photos and videos
function display_media(card, media) {

    const file = card.querySelector(".post-" + media.kind);
    file.src = media.url;
    file.hidden = false;
}

/////////////////////////////////
//  follow request notifications
////////////////////////////////
async function load_requests() {

    // get the follow requests 
    const response = await fetch("/M01041173/requests");

    if (!response.ok) {
        return;
    }

    const requests = await response.json();

    // clear out the previous requests
    request_list.replaceChildren();
    no_requests.hidden = requests.length > 0; // hide message

    // display each follow request
    for (const student of requests) {

        // get the card from html
        const card = request_template.content.cloneNode(true);
        card.querySelector(".request-name").textContent = student.name;

        // accept the follow request
        card.querySelector(".accept-request").onclick = async function () {

            // sending accept request to the server 
            const url = "/M01041173/requests/" + student._id;
            const result = await fetch(url, {method: "POST"});

            // reloading the request after update
            if (result.ok) {
                load_requests();
            }
        };

        // show request in the card
        request_list.appendChild(card);
    }
}

// open the notification bell
notifications.ontoggle = function () {
    if (notifications.open) {
        load_requests();
    }
};

// Like or unlike a post function
function like_post(card, post, view) {

    const button = card.querySelector(".like-post");

    // show the number of likes
    card.querySelector(".like-count").textContent = post.likeCount;

    let request_method = "POST";

    // check if student already liked the post
    if (post.liked) {
        button.classList.add("liked");
        request_method = "DELETE";
    }

    // send the like or unlike request
    button.onclick = function () {

        const url = "/M01041173/contents/" + post._id + "/likes";
        update_post(card, view, url, request_method);
    };
}

// display the post comments
function display_comments(card, post) {

    // get the cards from html
    const comments = card.querySelector(".post-comments");
    const list = card.querySelector(".comment-list");
    const template = document.getElementById("comment-template");

    // show the number of comments
    card.querySelector(".comment-count").textContent = post.comments.length;

    // display or hide the comments
    card.querySelector(".show-comments").onclick = function () {
        comments.hidden = !comments.hidden;
    };

    // show each comment
    for (const comment of post.comments) {

        const item = template.content.cloneNode(true);
        item.querySelector(".comment-name").textContent = comment.name;
        item.querySelector(".comment-text").textContent = comment.text;
        list.appendChild(item);
    }
}

// function to add a comment
function add_comment(card, post, view) {

    const form = card.querySelector(".comment-form");

    form.onsubmit = function (event) {

        event.preventDefault();

        // get the comment text
        const text = form.querySelector("input").value.trim();

        if (!text) {
            return;
        }

        // send the comment text
        const url = "/M01041173/contents/" + post._id + "/comments";

        update_post(card, view, url, "POST", {text});
    };
}

// update the post and send it
async function update_post(card, view, url, method, data) {

    const options = {method: method};

    // add the comment if given
    if (data) {
        options.headers = {"Content-Type": "application/json"};
        options.body = JSON.stringify(data);
    }

    // sending request to server
    const response = await fetch(url, options);

    if (!response.ok) {
        card.querySelector(".post-error").textContent = "Could not update post.";
        return;
    }

    // refresh posts
    load_posts(view);
}


// Filter the posts based on the selected page
function post_filters(view) {

    const filters = new URLSearchParams();
    filters.set("view", view);

    // retriving posts created by the logged in student
    if (view === "your-posts") {
        filters.set("view", "mine");
    }

    // display posts for selected classmate
    if (view === "student") {
        filters.set("studentId", selectedStudent);
    }

    // display posts for community discussions
    if (view === "discussion") {
        filters.set("view", "following");
        filters.set("community", active_community.code);
    }

    // filter following posts by community
    if (["following", "your-posts"].includes(view)) {
        if (feed_community.value !== "all") {
            filters.set("community", feed_community.value);
        }
    

    // search a post 
    if (post_search.value.trim()) {
            filters.set("q", post_search.value.trim());
        }
    }

    return filters;
}

// get the posts and display them
async function load_posts(view) {

    if (!view) {
        view = feed_view;
    }

    let list = published_posts;

    // choose where to display the posts
    if (["mine", "student"].includes(view)) {
        list = myPosts;
    }

    else if (view === "discussion") {
        list = discussion_posts;
    }

    // get the posts 
    let url = "/M01041173/contents?";

    if (view === "following") {

        if (post_search.value.trim() === "") {
            url = "/M01041173/feed?";
        }
    }


    const response = await fetch(url + post_filters(view));

    if (!response.ok) {
        list.textContent = "Error! could not load posts.";
        return;
    }

    const posts = await response.json();

    // Clear previous posts
    list.replaceChildren();

    // show no posts message
    if (list === myPosts) {
        noPosts.hidden = posts.length > 0;
    }

    // display message if there no posts of logged in user
    if (view === "your-posts") {
        if (posts.length === 0) {
            list.textContent = "No posts found.";
        }
    }

    // display the posts
    for (const post of posts) {
        const card = create_post_card(post, view);
        list.appendChild(card);
    }
}


////////////////////////////////
// Uploading image functions
////////////////////////////////

// show preview of registration picture
registration_photo.onchange = function () {

    const photo = registration_photo.files[0]; // get pic

    if (photo) {
        const image = URL.createObjectURL(photo);

        // display the picture
        document.getElementById("profile-pic").src = image;
        document.getElementById("user-pic").src = image;

        // display the image and hide the plus icon
        document.getElementById("profile-pic").classList.add("visible");
        document.getElementById("plus-icon").hidden = true;
    }
};


// show preview of post picture and video
media_input_button.onchange = function () {

    // get the attached media
    const file = media_input_button.files[0];
    const preview = document.getElementById("post-preview");
    const video = document.getElementById("video-preview");

    preview.hidden = true;
    video.hidden = true;
    video.pause();

    // show the attached media
    if (file) {

        if (file.type.startsWith("image/")) {
            preview.src = URL.createObjectURL(file);
            preview.hidden = false;
        }

        else if (file.type.startsWith("video/")) {
            video.src = URL.createObjectURL(file);
            video.hidden = false;
        }
    }
};

// show error if profile pic is not attached
registration_photo.oninvalid = function () {
    document.getElementById("profile-pic-error").textContent =
        "Please upload a profile picture.";
};

// hide preview of media when post form resets
post_form.onreset = function () {

    document.getElementById("post-preview").hidden = true;

    const video = document.getElementById("video-preview");
    
    video.pause();
    video.hidden = true;
    video.removeAttribute("src");
};

// upload the image or video
async function uploadMedia(file, url) {

    // add the file
    const form_data = new FormData();
    form_data.append('media', file);

    // send the file to server
    const response = await fetch(url, {
        method: 'POST',
        body: form_data
    });

    // checking the size of file
    if (response.status === 413) {
        throw new Error("Error file size should be under 20 MB.");
    }

    // getting server response
    const result = await response.json();

    // looking for errors
    if (!response.ok) {
        throw new Error(result.error);
    }
    return result.url;
}

////////////////////////////////////////////////
//   Create a post or a community discussion
////////////////////////////////////////////////
post_form.onsubmit = async function (event) {

    event.preventDefault();

    // getting the post information
    const post = {
        community: post_community.value,
        question: document.getElementById("post-question").value,
        description: post_description.value
    };

    // clear out old messages
    postFeedback.textContent = "";

    try {

        // Upload an image or a video
        const file = media_input_button.files[0];

        if (file) {
            post.mediaUrl = await uploadMedia(file, "/M01041173/upload");
        }

        // send the post to the server
        const response = await fetch("/M01041173/contents", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(post)
        });

        // display an error message
        if (!response.ok) {
            const result = await response.json();
            postFeedback.textContent = result.error;
            return;
        }

        // clear the form and close popup
        post_form.reset();
        post_popup.hidden = true;
        post_community.disabled = false;

        // show the post created notification
        const publish_status = document.getElementById("publish-post-status");
        publish_status.hidden = false;

        // hide the notification
        setTimeout(function () {publish_status.hidden = true;}, 3000);

        // refresh the posts after publishing it
        if (discussionCode) {
            discussionCode = "";
            load_posts("discussion");
        }
        else {
            your_posts_tab.click();
        }

    } catch (error) {
        postFeedback.textContent = error.message;
    }
};

// go back to registration form
backToRegistration.onclick = function () {

    registration_data = null;
    profileFeedback.textContent = "";

    form_checkbox.checked = false;
    display_page("login");
};

// retrieve the registration information
registerForm.onsubmit = async function (event) {

    event.preventDefault();

    // regex for registration validations 
    const name_regex = /^[a-zA-Z\s'-]+$/;
    const username_regex = /^[a-zA-Z0-9_]{3,10}$/;
    const email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const password_regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{6,}$/;
    const phone_regex = /^\+9715\d{8}$/;

    for (const error of registerForm.querySelectorAll(".error-message")) {
        error.textContent = "";
    }

    registerFeedback.textContent = "";

    // get the passwords
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    //  ensure both passwords match
    if (password !== confirmPassword) {
        registerFeedback.textContent = "Invalid! passwords do not match.";
        return;
    }

    // store the registration info temporarily
    registration_data = {
        name: document.getElementById("fullname").value.trim(),
        username: document.getElementById("register-username").value.trim(),
        email: document.getElementById("email").value.trim().toLowerCase(),
        password: password,
        dob: document.getElementById("user_dob").value,
        phone: document.getElementById("phone-number").value.replace(/\s/g, "")
    };

    // check the date of birth
    const dob = registration_data.dob;
    const current_year = new Date().getFullYear();
    const birth_year = Number(dob.slice(0, 4));

    // Check user full name
    if (name_regex.test(registration_data.name) === false) {
        document.getElementById("user-name-error").textContent = "Please enter your fullname";
        return;
    }

    // check username
    if (username_regex.test(registration_data.username) === false) {
        document.getElementById("username-error").textContent = "Please enter a username";
        return;
    }

    // check email
    if (email_regex.test(registration_data.email) === false) {
        document.getElementById("email-error").textContent = "Please enter your email";
        return;
    }

    // validate user's password with regex
    if (!password_regex.test(registration_data.password)) {
        document.getElementById("password-error").textContent = "Password must be 6+ characters with uppercase, lowercase & a number";
        return;
    }

    // Check phone number
    if (!phone_regex.test(registration_data.phone)) {
        document.getElementById("number-error").textContent = "Invalid UAE number. E.g., +971523080212";
        return;
    }

    // Date of birth validations
    if (dob === "") {
        document.getElementById("dob-error").textContent = "Please enter your date of birth.";
        return;
    }

    if (birth_year >= current_year) {
        document.getElementById("dob-error").textContent = "Please enter a date from a previous year.";
        return;
    }

    // start the registration session
    const response = await fetch("/M01041173/register-session", {method: "POST"});

    if (!response.ok) {
        registerFeedback.textContent = "Error! unable to start registration.";
        return;
    }

    display_page("profile");
};

//////////////////////////////////
// Send Login details to server
//////////////////////////////////
document.getElementById("login-form").onsubmit = async function (event) {

    event.preventDefault();

    // get the login details
    const data = {
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("login-password").value
    };

    // sending the login details to server
    const response = await fetch("/M01041173/login", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(data)
    });

    const result = await response.json();

    // checking the login status
    if (result.login) {
        display_page("home");
    }
    
    else {
        document.getElementById("loginFeedback").textContent = result.error;
    }
};


// Display the pages depending on login status
function display_page(page) {

    home_view.hidden = page !== "home";
    login_register_page.hidden = page !== "login";
    profile_setup_page.hidden = page !== "profile";

    // redirect homepage after login
    if (page === "home") {
        switch_page("home");
        load_user_profile();
    }
}
/////////////////////////////////////////
// Check if student is already in session
/////////////////////////////////////////
async function checkLogin() {

    const response = await fetch("/M01041173/login");
    const result = await response.json();

    if (profile_setup_page.hidden) {

        if (result.login) {
            display_page("home");
        }
        else {
            display_page("login");
        }
    }
}

////////////////////
// Logout the user
////////////////////
document.getElementById("logout-button").onclick = async function () {

    const response = await fetch("/M01041173/login", {method: "DELETE"});

    if (!response.ok) {
        return;
    }

    // clear the student information
    signedInStudent = null;
    profileDropdown.hidden = true;

    // clear the notifications
    notifications.open = false;
    request_list.replaceChildren();

    // reset the post form
    post_popup.hidden = true;
    post_form.reset();

    // redirect back to login page
    document.getElementById("login-form").reset();
    form_checkbox.checked = true;
    display_page("login");
};

///////////////////////////////
// Display student profile
///////////////////////////////
function showStudentProfile(student) {

        // display the info
        document.getElementById("stu-profile-pic").src = student.photo;
        document.getElementById("stu-profile-name").textContent = student.name;
        document.getElementById("stu-profile-programme").textContent = student.programme;
        document.getElementById("stu-profile-year-campus").textContent = student.yearCampus;
        document.getElementById("student-bio").textContent = student.bio;
        document.getElementById("student-interests").textContent = student.interests;

        switch_page("student-profile");
    }


// get students info for profile and classmates
function studentDetails(user) {

    const profile = user.profile;

    return {
        id: user._id,
        following: user.following,
        requested: user.requested,
        name: user.name,
        username: user.username,
        photo: user.profile_image,
        programme: profile.programme,
        yearCampus: profile.year + " - " + profile.campus,
        bio: profile.about,
        interests: profile.interests
    };
}

//////////////////////////////////////
// Get the logged in student's info
//////////////////////////////////////
async function load_user_profile() {

    // get profile information
    const response = await fetch("/M01041173/profile");
    const user = await response.json();

    if (home_view.hidden) {
        return;
    }

    if (!response.ok) {
        return;
    }

    // store student info
    signedInStudent = studentDetails(user);


    // display username and profile pic
    document.getElementById("profile-username").textContent = signedInStudent.username;
    document.getElementById("user-picture").src = signedInStudent.photo;
    document.getElementById("logged-in-user").hidden = false;
}

// open or close the profile dropdown
profileButton.onclick = function () {
    profileDropdown.hidden = !profileDropdown.hidden;
};

/////////////////////////////////////
// Display logged in user profile
/////////////////////////////////////
view_your_profile.onclick = function () {

    if (!signedInStudent) {
        return;
    }

    // Close profile dropdown and hide follow button
    profileDropdown.hidden = true;
    followProfile.hidden = true;

    // redirect back to homepage
    selectedStudent = null;

    // display the profile info
    showStudentProfile(signedInStudent);

    // display their posts
    myPosts.replaceChildren();
    noPosts.hidden = true;
    load_posts("mine");
};

///////////////////////////////////////////
// Filter the students from sidebar
///////////////////////////////////////////
studentFilters.onsubmit = function (event) {

    event.preventDefault();

    const fields = new FormData(studentFilters);
    appliedFilters = new URLSearchParams(fields);

    search_users();
};

// reset the student filters
studentFilters.onreset = function () {

    studentSearch.value = "";
    appliedFilters = new URLSearchParams();
    search_users();
};

studentSearch.oninput = search_users;

// search and filter the classmates
async function search_users() {

    // search and get matching results
    appliedFilters.set("q", studentSearch.value.trim());
    const response = await fetch("/M01041173/users?" + appliedFilters);

    if (!response.ok) {
        studentCount.textContent = "Could not load classmates.";
        return;
    }

    const students = await response.json();

    // clear previous results and show the student count
    classmateList.replaceChildren();
    studentCount.textContent = students.length + " students found";

    // display student cards
    for (const user of students) {
        display_student(user);
    }
}

/////////////////////////////////
// Display student information
/////////////////////////////////   
function display_student(user) {

    const student = studentDetails(user);

    // get the student card from html
    const card = studentTemplate.content.cloneNode(true);

    // display the student details
    card.querySelector("img").src = student.photo;
    card.querySelector("h3").textContent = student.name;
    card.querySelector(".student-handle").textContent = student.username;
    card.querySelector(".student-course").textContent = student.programme;
    card.querySelector(".student-location").textContent = student.yearCampus;
    card.querySelector(".stu-bio").textContent = student.bio;
    card.querySelector(".hobbies").textContent = student.interests.join(", ");

    // view student's profile
    card.querySelector(".view-student-profile").onclick = function () {
        open_student_profile(student.id);
    };

    // Follow or unfollow  a student
    const button = card.querySelector(".follow-student");
    follow_profile_button(button, student, studentCount);

    // adding student card to the page
    classmateList.appendChild(card);
}

////////////////////////////////////
// Follow or unfollow a user
////////////////////////////////////
function follow_profile_button(button, student, feedback) {

    button.classList.toggle("following", student.following);
    button.classList.toggle("requested", student.requested);

    button.onclick = async function () {

        const url = "/M01041173/follow/" + student.id;
        let method = "POST";

        // check if student followed or request already
        if (student.following || student.requested) {
            method = "DELETE";
        }

        const response = await fetch(url, {method: method});

        // Update following status
        if (response.ok) {

            student.following = false;
            student.requested = method === "POST";

            button.classList.toggle("following", student.following);
            button.classList.toggle("requested", student.requested);
        }
        else {
            feedback.hidden = false;
            feedback.textContent = "Could not update request.";
        }
    };
}

/////////////////////////////////////////
// Display the selected user's profile
/////////////////////////////////////
async function open_student_profile(id) {

    // getting the student's information
    const response = await fetch("/M01041173/users/" + id);

    if (!response.ok) {
        studentCount.textContent = "Error! unable to open this profile.";
        return;
    }

    const user = await response.json();
    const student = studentDetails(user);

    // Store selected student
    selectedStudent = id;

    // displaying the follow button
    followProfile.hidden = false;
    follow_profile_button(followProfile, student, profile_status);

    // display the profile and posts
    showStudentProfile(student);
    myPosts.replaceChildren();
    noPosts.hidden = true;
    load_posts("student");
}

////////////////////////////////
// Setup the user profile
////////////////////////////////
profile_form.onsubmit = function (event) {

    event.preventDefault();
    const fields = new FormData(profile_form);

    // adding the profile information to registration data
    registration_data.profile = {
        programme: fields.get("programme"),
        year: fields.get("year"),
        campus: fields.get("campus"),
        interests: fields.getAll("hobbies"),
        about: fields.get("about")
    };

    register_user();
};

////////////////////
// Register user
////////////////////
async function register_user() {

    // pluoad profile picture
    const photo = registration_photo.files[0];

    if (photo) {
        try {
            registration_data.profileImageUrl = await uploadMedia(
                photo, "/M01041173/profile-upload"
            );
        }
        catch (error) {
            profileFeedback.textContent = error.message;
            return;
        }
    }

    // send the user details to the server
    const response = await fetch("/M01041173/users", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(registration_data)
    });
 

    // show the error message
    if (!response.ok) {
        const result = await response.json();
        profileFeedback.textContent = result.error;
        return;
    }

    // remove the registration data
    registerForm.reset();
    document.getElementById("profile-pic").classList.remove("visible");
    document.getElementById("plus-icon").hidden = false;
    profile_form.reset();
    registration_data = null;

    // display the login page
    form_checkbox.checked = true;
    display_page("login");
}


////////////////////////////////
// Campus resources - weather 
////////////////////////////////

// display dubai weather
async function load_weather() {

    const response = await fetch("/M01041173/weather");
    const weather = await response.json();

    // show the temperature
    weather_temperature.textContent = weather.temperature + "°C";

    // show the weather condition
    const weather_condition = weather.code;

    if (weather_condition === 0) {
        weather_status.textContent = "Clear sky";
    }
    else if (weather_condition <= 3) {
        weather_status.textContent = "Cloudy";
    }
    else if (weather_condition <= 48) {
        weather_status.textContent = "Foggy";
    }
    else if (weather_condition <= 67) {
        weather_status.textContent = "Rainy";
    }
    else if (weather_condition <= 77) {
        weather_status.textContent = "Snow";
    }
    else if (weather_condition <= 82) {
        weather_status.textContent = "Rain showers";
    }
    else if (weather_condition <= 86) {
        weather_status.textContent = "Snow showers";
    }
    else {
        weather_status.textContent = "Thunderstorm";
    }
}

// search study books in campus resources
search_book.onclick = async function () {

    const topic = book_search.value.trim();

    if (!topic) return;

    // get books from server
    const response = await fetch("/M01041173/books?q=" + encodeURIComponent(topic));
    const books = await response.json();

    // remove any previous results
    book_results.replaceChildren();

    // display the book content
    for (const book of books) {

        const card = book_template.content.cloneNode(true);
        card.querySelector(".book-title").textContent = book.title;
        card.querySelector(".book-author").textContent = book.author_name;
        book_results.appendChild(card);
    }
};

////////////////////////////////
// AI Integration
////////////////////////////////

// improve post grammar
improve_grammar.onclick = async function () {

    const description = post_description.value.trim();

    if (!description) {
        postFeedback.textContent = "Please enter a description.";
        return;
    }

    // sending description to the server
    const response = await fetch("/M01041173/grammar", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({description: description})
    });

    if (!response.ok) {
        postFeedback.textContent = "Could not improve grammar.";
        return;
    }

    const result = await response.json();

    // show the updated description
    post_description.value = result.grammar;
    postFeedback.textContent = "";
};

// recommend books to the user via AI
recommend_books.onclick = async function () {

    const response = await fetch("/M01041173/recommend-books");

    if (!response.ok) {
        book_results.textContent = "Could not recommend books.";
        return;
    }

    const result = await response.json();

    // reusing the existing book search
    book_search.value = result.topic;
    search_book.click();
};

////////////////////////////////
// show password function
////////////////////////////////

const eye_buttons = document.querySelectorAll(".eye-icon");

// show or hide passwords
for (const button of eye_buttons) {

    button.onclick = function () {

        const password = document.getElementById(button.dataset.password);

        // show the password
        if (password.type === "password") {
            password.type = "text";
            button.classList.add("visible");
            button.setAttribute("aria-label", "Hide password");
        }
        else {
            // hide the password
            password.type = "password";
            button.classList.remove("visible");
            button.setAttribute("aria-label", "Show password");
        }
    };
}

// Check login status
checkLogin();