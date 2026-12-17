// declare all the modules required
import { MongoClient, ServerApiVersion, ObjectId } from 'mongodb';
import express from 'express';
import bodyParser from 'body-parser';
import fileUpload from 'express-fileupload';
import { v4 as uuid } from 'uuid';
import expressSession from 'express-session';
import axios from 'axios';

export class Database{

    // MongoDB database and client
    #database;
    #client;

    constructor(databaseName, connectionURI) {

        // create client
        this.#client = new MongoClient(connectionURI, {
            serverApi: {
                version: ServerApiVersion.v1,
                strict: false,
                deprecationErrors: true,
            }
        });

        this.#database = this.#client.db(databaseName);
}

async connect() {
    await this.#client.connect();

    // prevent no duplicates in the users collection
    const collection = this.#database.collection('users');
    await collection.createIndex({ email: 1 }, { unique: true });
    await collection.createIndex({ username: 1 }, { unique: true });
}

// find login users
async find_login_users(email) {

    // get and return the users from the users collection
    const collection = this.#database.collection('users');
    const query = { email: email };

    const user = await collection.findOne(query);
    return user;
}

// get user profile info from database
async get_profile_info(userId) {

    const collection = this.#database.collection('users');
    const user = await collection.findOne({_id: new ObjectId(userId)}); // find the user

    if (user === null) {
        return null;
    }
    
    // return the required fields
    return {
        name: user.name,
        username: user.username,
        profile_image: user.profile_image,
        profile: user.profile
    };
}

// find classmates to display their info
async find_students(userId, query) {

    // get the user info
    const collection = this.#database.collection('users');
    const user = await collection.findOne({_id: new ObjectId(userId)});
    const students = await collection.find(query).toArray();


    if (user === null) {
        return [];
    }

    // find if user follows anyone
    const following = user.following || [];

    // get the pending follow requests
    let requested = [];

    if (user.requested) {
        requested = user.requested;
    }
    const classmates = [];

    // find and return the required fields
    for (const student of students) {

        const user_id = student._id.toString();
        const is_following = following.includes(user_id);

        classmates.push({
            _id: student._id,
            name: student.name,
            username: student.username,
            profile_image: student.profile_image,
            profile: student.profile,
            following: is_following,
            requested: requested.includes(user_id)
        });
    }

    return classmates;
}

// add new user
async add_user(new_user) {

    const collection = this.#database.collection('users');
    const result = await collection.insertOne(new_user); // insert new user

    // return id of new user
    return result.insertedId;
}

//  get the communites and send the required info
async get_communities(userId) {

    const collection = this.#database.collection("communities");
    const communities = await collection.find({}).toArray();

    const result = [];

    for (const community of communities) {

        result.push({
            code: community.code,
            memberCount: community.members.length,
            joined: community.members.includes(userId)
        });
    }

    return result;
}


// join a community
async join_community(code, userId) {

    const collection = this.#database.collection('communities');

    // get the community id and add memeber
    const query = {code: code};
    const update = {$addToSet: {members: userId}};

    return await collection.updateOne(query, update); // update it
}

// leave a community
async leave_community(code, userId) {

    const collection = this.#database.collection('communities');

    // get the community id and remove member
    const query = {code: code};
    const update = {$pull: {members: userId}};

    return await collection.updateOne(query, update);
}

// add a post in collection
async add_post(post) {

    const collection = this.#database.collection('posts');

    // inserting the post
    await collection.insertOne(post);
    return post;
}

// get post creator information
async get_author(userId) {

    const collection = this.#database.collection('users');

    if (!ObjectId.isValid(userId)) {
        return null;
    }

    // get the user from server
    const user = await collection.findOne({_id: new ObjectId(userId)});

    if (user === null) {
        return null;
    }

    // returning the required information
    return {
        _id: user._id,
        name: user.name,
        username: user.username,
        profile_image: user.profile_image
    };
}


// retrive the posts from server
async get_posts(userId, view, community, studentId, search) {

    // get the collections
    const users = this.#database.collection("users");
    const posts = this.#database.collection("posts");

    // get info of logged-in student
    const user = await users.findOne({_id: new ObjectId(userId)});

    if (!user) {
        return [];
    }

    const following = user.following || [];
    const query = {};

    // filtering posts based on selected page
    if (view === "mine") {
        query.userId = userId;
    }

    else if (view === "student") {

        if (!following.includes(studentId)) {
            return [];
        }

        query.userId = studentId;
    }

    else if (view === "following") {
        query.userId = {$in: following};
    }

    // filter the posts by community
    if (community) {
        query.community = community;
    }

    // searching a post
    if (search) {
        const text = new RegExp(RegExp.escape(search), "i");

        query.$or = [
            {question: text},
            {description: text}
        ];
    }

    // get the latest posts
    const result = await posts.find(query).sort({_id: -1}).toArray();

    for (const post of result) {

        // getting the post owner's information
        post.author = await this.get_author(post.userId);

        // getting post likes
        post.likeCount = post.likes.length;
        post.liked = post.likes.includes(userId);

        delete post.likes;

        // retrive post owner's information
        for (const comment of post.comments) {

            const student = await this.get_author(comment.userId);

            if (student) {
                comment.name = student.name;
            }
            else {
                comment.name = "Former student";
            }
        }
    }

    return result;
}


// Like a post
async like_post(id, userId) {

    // get the collection and required info
    const collection = this.#database.collection('posts');
    const query = {_id: new ObjectId(id)};
    const update = {    $addToSet: {likes: userId}};

    // send the update to server
    return await collection.updateOne(query, update);
}

// Unlike a post
async unlike_post(id, userId) {

    // get the collection and required info
    const collection = this.#database.collection('posts');
    const query = {_id: new ObjectId(id)};
    const update = {$pull: {likes: userId}};

    // send the update to server
    return await collection.updateOne(query, update);
}

// Adding a comment to a post
async add_comment(id, userId, text) {

    const collection = this.#database.collection('posts');

    // storing the comment information
    const comment = {
        userId: userId,
        text: text,
        createdAt: new Date()
    };

    // find the post and add comment
    const query = {_id: new ObjectId(id)};
    const update = {$push: {comments: comment}};

    // update the post
    return await collection.updateOne(query, update);
}

// follow or unfollow a student
async follow_user(userId, authorId, follow) {

    const collection = this.#database.collection('users');

    // find the student to follow
    const student = await collection.findOne({
        _id: new ObjectId(authorId)
    });

    // ensure student exsist
    if (student === null) {
        return false;
    }

    // finding logged in user
    const query = {_id: new ObjectId(userId)};

    let update;

    // send request to follow user
    if (follow) {
        query.following = {$ne: authorId};
        update = {$addToSet: {requested: authorId}};
    }
    else {
        // unfollow or cancel request
        update = {$pull: {following: authorId, requested: authorId}};
    }

    // update statu
    await collection.updateOne(query, update);

    return true;
}

// get the pending follow requests
async get_requests(userId) {

    // get user collection and required info
    const collection = this.#database.collection("users");
    const query = {requested: userId};
    const options = {projection: {name: 1, username: 1}};

    // return the request
    return await collection.find(query, options).toArray();
}

// functiont to accept follow request
async accept_request(userId, studentId) {

    // get collection and required info
    const collection = this.#database.collection("users");
    const query = {
        _id: new ObjectId(studentId),
        requested: userId
    };

    // add student to following and remove request
    const update = {
        $addToSet: {following: userId},
        $pull: {requested: userId}
    };

    // update the collection 
    return await collection.updateOne(query, update);
}}

// set database using the variables from .env
const db = new Database(
    process.env.MONGODB_DATABASE,
    process.env.MONGODB_URI
);

// connecting to mongodb
await db.connect();

/////////////////////////
// Setting up express
/////////////////////////

const app = express();

// configuring the express routes
app.use('/M01041173/uploads', express.static('uploads'));
app.use('/M01041173', express.static('public'));
app.use(bodyParser.json());

// show the id in the url
app.get('/', (request, response) => {
    response.redirect('/M01041173/');
});

// configuring the session for user
app.use(
    expressSession({
        secret: 'flink',
        cookie: { maxAge: 3600000  },
        resave: false,
        saveUninitialized: true
    })
);

// creating a registration session
app.post('/M01041173/register-session', (request, response) => {

    request.session.registering = true;
    response.send({message: "Registration has been started."});
});


// store uploaded file info & configure file upload limits
const uploadedFiles = new Map();
const upload = fileUpload({
    createParentPath: true,
    limits: { fileSize: 20 * 1024 * 1024, files: 1 },
    abortOnLimit: true
});

// routes for uploading posts & profile pics
app.post('/M01041173/upload', require_login, upload, save_file);
app.post('/M01041173/profile-upload', registration_session, upload, save_file);

// check the user's session status
function registration_session(request, response, next) {

    if (request.session.registering) {
        next();
    }
    else {
        response.status(401).send({error: "Error please register first!"});
    }
}

// save the uploaded file
function save_file(request, response) {

    // check to see if a file has been submitted
    if (!request.files) {
        return response.status(400).send({error: "Files missing"});
    }

    // get the uploaded file
    let myFile = request.files.media;

    // esnure the file exists
    if (!myFile) {
        return response.status(400).send({error: "Files missing"});
    }

    // define the supported image and video formats
    const images = ["image/jpeg", "image/png", "image/webp"];
    const videos = ["video/mp4", "video/webm"];
    let file_type;

    // check the file types of the uploads
    if (images.includes(myFile.mimetype)) {
        file_type = "image";
    }
    else if (videos.includes(myFile.mimetype)) {
        file_type = "video";
    }
    else {
        return response.status(415).send({error: "Error! This file type is not supported"});
    }

    // only allowing to upload images during registration
    if (request.path === "/M01041173/profile-upload") {

        if (file_type !== "image") {
            return response.status(400).send({
                error: "Error please upload an image."
            });
        }
    }

    // get file extension
    let extension = myFile.mimetype.split("/")[1];

    // make sure that file name is unique
    let newFileName = uuid() + "." + extension;

    // place the file in the uploads folder
    myFile.mv('./uploads/' + newFileName, function(err) {

        if (err) {
            return response.status(500).send({error: "Upload failed"});
        }

        let url = '/M01041173/uploads/' + newFileName;

        // store the uploaded image in session
        if (request.path === "/M01041173/profile-upload") {
            request.session.profileImageUrl = url;
        }

        // store the uploaded file info
       	uploadedFiles.set(url, {url: url,kind: file_type});

        // send back confirmation of the upload to the client.
        response.send({
            filename: myFile.name,
            upload_files: true,
            url: url
        });
    });
}

// ensure a logged in user can access the features
function require_login(request, response, next) {

    if (!("userId" in request.session)) {
        response.status(401).send({error: "Please login before continuing."});
        return;
    }

    next();
}

// get the communities
app.get('/M01041173/communities', require_login, async (request, response) => {

    try {
        // get logged in user's community information
        const userId = request.session.userId;
        const communities = await db.get_communities(userId);
        response.send(communities);

    } catch (error) {
        response.status(500).send({ error: 'Error unable to load communities.' });
    }

});


// get the pending follow notifications
app.get("/M01041173/requests", require_login, async (request, response) => {

    // getting logged in user's pending follow request
    const userId = request.session.userId;
    const requests = await db.get_requests(userId);
    response.send(requests);
});

// accept the follow request
app.post("/M01041173/requests/:id", require_login, async (request, response) => {

    // get logged in user and request sender ids
    const userId = request.session.userId;
    const studentId = request.params.id;

    // validating the request sender's id
    if (!ObjectId.isValid(studentId)) {
        return response.status(400).send({error: "Error invalid request."})
    }

    // accept follow request
    const result = await db.accept_request(userId, studentId);

    // validate the sender's request and accept it
    if (result.matchedCount === 0) {
        return response.status(404).send(
        {error: "Error! the requested information not found."})
    }

    response.send({accepted: true});
});

// express routes to join or leave a community
app.post('/M01041173/communities/:code/members', require_login, join_leave_community);
app.delete('/M01041173/communities/:code/members', require_login, join_leave_community);

// function to join or leave a community
async function join_leave_community(request, response) {

    // get community code and logged in user's id
    const code = request.params.code;
    const userId = request.session.userId;

    // checking if user wants to join
    const join = request.method === 'POST';

    try {
        let result;

        // join or leave the community
        if (join) {
            result = await db.join_community(code, userId);
        }

        else {
            result = await db.leave_community(code, userId);
        }

        // checking if community exists
        if (!result.matchedCount) {
            return response.status(404).send({ error: 'Community not found.' });
        }

        response.send({ joined: join });

    } catch (error) {
        response.status(500).send({ error: 'Could not update your membership.' });
    }
}

// retrive the posts of students who you follow
app.get('/M01041173/feed', require_login, async (request, response) => {

    // get logged in user's id and the choosen community
    const userId = request.session.userId;
    const community = request.query.community;

    // validating the community filter
    if (community !== undefined) {
        if (typeof community !== "string") {
            return response.status(400).send({error: "Error invalid community."});
        }
    }
    // get and return the posts from followed user
    const posts = await db.get_posts(userId, "following", community);
    response.send(posts);
});


// create a new post
app.post('/M01041173/contents', require_login, async (request, response) => {

    // retrive the logged in user id and post info
    const userId = request.session.userId;
    const data = request.body;

    // validate the post details 
    if (!data) {
        return response.status(400).send({error: "Error please enter post details."});
    }

    if (typeof data.question !== 'string') {
        return response.status(400).send({error: 'Error please enter a question.'});
    }

    if (typeof data.community !== "string") {
        return response.status(400).send({error: "Error please choose a community."});
    }

    // store the post information
    const post = {
        community: data.community,
        question: data.question.trim(),
        description: data.description.trim(),
        userId,
        createdAt: new Date(),
        likes: [],
        comments: []
    };

    // attach the uploaded media
    if (data.mediaUrl) {
        const media = uploadedFiles.get(data.mediaUrl);

        if (!media) {
            return response.status(400).json({ error: 'Error please add the attachment.' });
        }

        post.media = media;
    }

    // save the post
    try {
        const savedPost = await db.add_post(post);
        return response.status(201).json(savedPost);

    } catch {
        return response.status(500).json({ error: 'Error unable to save the post.' });
    }
});

// retrieve and filter posts
app.get('/M01041173/contents', require_login, async (request, response) => {

    // getting the search and filter values
    const userId = request.session.userId;
    const community = request.query.community;
    const studentId = request.query.studentId;

    let search = request.query.q;
    let view = request.query.view;

    // set the default values
    if (search === undefined) {
        search = "";
    }

    if (view === undefined) {
        view = "all";
    }

    // validating the search
    if (typeof search !== "string") {
        return response.status(400).send({error: "Error the search is invalid."});
    }

    // validating  the choosen feed
    if (!["all", "mine", "following", "student"].includes(view)) {
        return response.status(400).send({error: "Invalid feed."});
    }

    if (view === "student") {
        if (typeof studentId !== "string") {
            return response.status(400).send({error: "error invalid student ID."});
        }

        if (!ObjectId.isValid(studentId)) {
            return response.status(400).send({error: "error invalid student ID."});
        }
    }

    if (community !== undefined) {
        if (typeof community !== "string") {
            return response.status(400).send({error: "error invalid community."});
        }
    }

    // get and return the posts
    try {
        const posts = await db.get_posts(userId, view, community, studentId, search.trim());
        response.send(posts);
    }
    catch (error) {
        response.status(500).send({error: "error unable to load the posts."});
    }
});

// express routes to like or unlike a post
app.post('/M01041173/contents/:id/likes', require_login, update_likes);
app.delete('/M01041173/contents/:id/likes', require_login, update_likes);

// update the likes on a post
async function update_likes(request, response) {

    // get the user and post id
    const id = request.params.id;
    const userId = request.session.userId;

    if (!ObjectId.isValid(id)) {
        return response.status(400).send({error: "error invalid post id."});
    }

    // put like or remove like from the post
    let result;

    if (request.method === "POST") {
        result = await db.like_post(id, userId);
    }
    else {
        result = await db.unlike_post(id, userId);
    }

    if (result.matchedCount === 0) {
        return response.status(404).send({error: "error unable to find the post!"});
    }

    response.send({message: "Yayy Like status updated successfully!"});
}

// add a comment to a post
app.post('/M01041173/contents/:id/comments', require_login, async (request, response) => {

    const id = request.params.id;
    const userId = request.session.userId;

    // validating the post id
    if (!ObjectId.isValid(id)) {
        return response.status(400).send({error: "error invalid post id."});
    }

    // get and validate the comment
    if (!request.body) {
        return response.status(400).send({error: "error please enter a comment."});
    }

    const text = request.body.text;

    if (typeof text !== "string") {
        return response.status(400).send({error: "error invalid comment."});
    }

    if (!text.trim()) {
        return response.status(400).send({error: "error please enter a comment."});
    }

    // save the comment
    const result = await db.add_comment(id, userId, text.trim());

    if (result.matchedCount === 0) {
        return response.status(404).send({error: "error post not found."});
    }

    response.status(201).send({message: " Comment has been added."});
});
// express routes to follow or unfollow a student
app.post('/M01041173/follow/:id', require_login, update_follow);
app.delete('/M01041173/follow/:id', require_login, update_follow);

// update the following status
async function update_follow(request, response) {

    const id = request.params.id;
    const userId = request.session.userId;

    if (!ObjectId.isValid(id)) {
        return response.status(400).send({error: "error invalid student id."});
    }

    const authorId = id.toLowerCase();

    // preventing users from following themselves
    if (authorId === userId) {
        return response.status(400).send({error: "invalid you cannot follow yourself."});
    }

    // updating the following status
    const follow = request.method === "POST";
    const found = await db.follow_user(userId, authorId, follow);

    if (!found) {
        return response.status(404).send({error: "Student not found."});
    }

    response.send({message: "Following status updated successfully."});
}

// search and filter classmates
app.get('/M01041173/users', require_login, async (request, response) => {

    const userId = request.session.userId;

    // exclude the logged in student
    const query = {_id: {$ne: new ObjectId(userId)}};

    // getting search and filter values
    const search = request.query.q;
    const programme = request.query.programme;
    const year = request.query.year;

    // search by name or username
    if (typeof search === "string") {

        const keyword = search.trim().replace(/^@/, "");

        if (keyword) {
            const text = new RegExp(RegExp.escape(keyword), "i");

            query.$or = [
                {name: text},
                {username: text}
            ];
        }
    }

    // filter based on programme
    if (programme) {
        query["profile.programme"] = programme;
    }

    // filter based on year
    if (year) {
        query["profile.year"] = {$in: [].concat(year)};
    }

    // get and return the matching students
    const students = await db.find_students(userId, query);
    response.send(students);
});

// get the selected user's profile details
app.get('/M01041173/users/:id', require_login, async (request, response) => {
    
    const id = request.params.id;

    // get the student's id
    const query = { _id: new ObjectId(id) };
    const students = await db.find_students(request.session.userId, query);

    if (!students.length){
        return response.status(404).send({error:"Invalid! student not found"});
    }
    
    response.send(students[0])
});


// get the logged in user's profile
app.get('/M01041173/profile', require_login, async (request, response) => {

    // get user id and the profile
    const userId = request.session.userId;
    const user = await db.get_profile_info(userId)

    if (!user) {
        return response.status(401).send({ error: 'Invalid! Profile not found' });
    }

    // send profile back
    response.send(user);
});

// Register the user
app.post('/M01041173/users', async (request, response) => {

    // gettinf data from message body
    const data = request.body;

    if (!data) {
        return response.status(400).send({error: "please enter your registration details."});
    }

    // check the registration fields
    const fields = [data.name, data.username, data.email, data.password, data.phone, data.dob];

    for (const field of fields) {
        if (typeof field !== "string") {
            return response.status(400).send({error: "Complete your registration details."});
        }
    }

    // get and validate the uploaded image
    const image = uploadedFiles.get(data.profileImageUrl);

    if (!image) {
        return response.status(400).send({error: "error please upload a profile picture."});
    }

    if (data.profileImageUrl !== request.session.profileImageUrl) {
        return response.status(400).send({error: "error invalid profile picture."});
    }

    // retrieve ther user's profile details
    const profile = data.profile;

    if (!profile) {
        return response.status(400).send({error: "Please complete your profile."});
    }

    // save the profile information after validations
    const newUser = {
        profile_image: image.url,
        name: data.name.trim(),
        username: data.username.trim(),
        email: data.email.trim().toLowerCase(),
        password: data.password,
        user_dob: data.dob,
        phone: data.phone,
        profile: profile,
    };

    try {

        // adding new user to database
        await db.add_user(newUser);

        // end the registration session
        delete request.session.registering;
        delete request.session.profileImageUrl;

        // sending the update to client
        response.status(201).send({
            registration: true,
            message: "account was successfully created."
        });

    } catch (error) {

        //error handling for duplicates
        if (error.code === 11000) {
            return response.status(409).send({error: "Email or username already exists."});
        }

        response.status(500).send({error: "Unable to create the account."});
    }
});

// Logging the user in
app.post('/M01041173/login', async (request, response) => {

    const userLogin = request.body;

    if (!userLogin) {
        return response.status(400).send({error: "Please enter your login details."});
    }

    // checking if there is already a matching user
    const email = String(userLogin.email).toLowerCase();
    const user = await db.find_login_users(email);

    // validating the login details
    if (!user) {
        return response.status(401).send({
            login: false, 
            error: "error either the email is incorrect or password."});
    }

    if (user.password !== userLogin.password) {
        return response.status(401).send({
            login: false, 
            error: "error either the email is incorrect or password."});
    }

    // store logged in user's details and quit
    request.session.userId = user._id.toString();
    response.send({login: true, email: user.email});
});

// Return user's login status
app.get('/M01041173/login', function login_status(request, response) {

    if (!("userId" in request.session)) {
        response.send({login: false});
    }
    else {
        response.send({login: true});
    }
});


// Log ther user out
app.delete('/M01041173/login', function logout_user(request, response) {

    // Destroy session
    request.session.destroy(err => {

        if (err) {
            response.status(500).send({error: "Error! logout is failed"});
        }
        else {
            response.send({login: false});
        }
    });
});

////////////////////////////////////////
// Campus resources - external APIs
////////////////////////////////////////

// get dubai weather
app.get('/M01041173/weather', require_login, async (request, response) => {

    const url = "https://api.open-meteo.com/v1/forecast?latitude=25.2048&longitude=55.2708&current=temperature_2m,weather_code";

    // getting weather data via axios 
    const result = await axios.get(url);
    const weather = result.data.current;

    // return the weather information
    response.send({
        temperature: weather.temperature_2m,
        code: weather.weather_code
    });


});

// search study books
app.get('/M01041173/books', require_login, async (request, response) => {

    // get the search topic
    const topic = request.query.q;

    const url = "https://openlibrary.org/search.json?q=" +
        encodeURIComponent(topic) + "&fields=title,author_name&limit=5";

    // retrive the book and return the results
    const result = await axios.get(url);
    response.send(result.data.docs);
});


////////////////////////////
// AI Integration section
////////////////////////////

const groq_url = "https://api.groq.com/openai/v1/chat/completions";

///////////////////
// Feature 1
//////////////////

// improving the grammar of the post description
app.post('/M01041173/grammar', require_login, async (request, response) => {

    const description = request.body.description;

    // the prompt for AI
    const prompt = "Correct the grammar and spelling of the following text. Keep the original meaning. Return only the corrected text: " + description;

    // sending the request to Groq
    const result = await axios.post(groq_url, {

        model: "openai/gpt-oss-20b",

        messages: [
            {role: "user", content: prompt}
        ]

    }, {
        headers: {
            Authorization: "Bearer " + process.env.GROQ_API_KEY
        }
    });

    // get the result - corrected grammer
    const grammar = result.data.choices[0].message.content;

    response.send({grammar: grammar});
});

///////////////////
// Feature 2
///////////////////

// suggest the user a books based thier profile
app.get('/M01041173/recommend-books', require_login, async (request, response) => {

    // geting thier profile info
    const user = await db.get_profile_info(request.session.userId);
    const programme = user.profile.programme;
    const year = user.profile.year;

    // prompt for AI recommendation 
    const prompt = `Recommend one book search topic for a ${year} student studying ${programme}. Return only the topic.`;

    // send the request to groq
    const result = await axios.post(groq_url, {
        model: "openai/gpt-oss-20b",
        messages: [
            {role: "user", content: prompt}
        ]
    }, {
        headers: {
            Authorization: "Bearer " + process.env.GROQ_API_KEY
        }
    });

    // extract recommendation
    const topic = result.data.choices[0].message.content;

    response.send({topic: topic});
});

// starting the server
app.listen(8080);
console.log("Listening on port 8080");