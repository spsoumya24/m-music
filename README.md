# M-Music — বাংলা সেটআপ নির্দেশিকা

এটি M-Music-এর আপডেট করা Starter Website। এতে Home, Search, Library, Profile, Bottom Navigation, Music Player, Premium রঙিন M-Music Header, Google Login, Email/Password Registration ও Login, Password Reset এবং Logout রয়েছে।

## ১. ZIP থেকে ফাইল বের করুন

ZIP Extract করলে `index.html`, `style.css`, `script.js` এবং `README.md` পাবেন।

## ২. GitHub-এ আপডেট করুন

1. GitHub Repository `m-music` খুলুন: https://github.com/spsoumya24/m-music
2. পুরোনো `index.html`, `style.css`, `script.js` ও `README.md` ফাইল Replace করুন।
3. নতুন ফাইলগুলো Upload করুন।
4. **Commit changes** চাপুন।
5. GitHub Pages আপডেট হতে কয়েক মিনিট অপেক্ষা করুন।

## ৩. Firebase Authentication চালু আছে কি না দেখুন

Firebase Project `m-music-2cab3`-এ গিয়ে:

1. **Authentication → Sign-in method** খুলুন।
2. **Google** এবং **Email/Password** Provider Enabled আছে কি না নিশ্চিত করুন।
3. Email/Password চালু থাকবে। Email link (passwordless) চালু করা বাধ্যতামূলক নয়।

## ৪. Authorized Domain যোগ করুন

1. **Authentication → Settings → Authorized domains** খুলুন।
2. `spsoumya24.github.io` তালিকায় না থাকলে Add domain দিয়ে যোগ করুন।
3. Save করুন।

## ৫. Login কীভাবে কাজ করবে

- **Continue with Google:** Google Account নির্বাচন করে Login করবে।
- **Create account:** নতুন Account খুলতে নাম, Email এবং কমপক্ষে ৬ অক্ষরের Password লিখে Create account চাপবে।
- **Sign in:** আগে থেকে Account থাকলে Email ও Password দিয়ে Login করবে।
- **Forgot password?:** Email লিখে এই বাটনে চাপলে Password Reset Link পাঠানো হবে।
- **Sign out:** Login করা অবস্থায় Profile পেজ থেকে Logout করা যাবে।
- Login হলে Header-এ ব্যবহারকারীর নাম এবং Profile অংশে Email/Google Profile Picture দেখাবে।

## ৬. নিজের গান যোগ করার নিয়ম

1. Repository-তে `audio` নামে Folder তৈরি করুন।
2. নিজের তৈরি অথবা ব্যবহারের অনুমতি আছে এমন MP3 ফাইল Upload করুন।
3. `script.js`-এর `tracks` তালিকায় `src`-এ ফাইলের ঠিকানা লিখুন। উদাহরণ: `audio/my-song.mp3`
4. গানের `title`, `artist` ও `symbol` নিজের মতো বদলান।

অনুমতি ছাড়া বাণিজ্যিক Copyright গান Upload বা Stream করবেন না। Demo Tracks-এর `src` ফাঁকা থাকায় সেগুলো প্রকৃত অডিও চালাবে না।

## ৭. ফাইলগুলোর কাজ

- `index.html` — ওয়েবসাইটের কাঠামো, পেজ এবং Login Form।
- `style.css` — রং, Premium ডিজাইন ও মোবাইল Layout।
- `script.js` — Navigation, Search, Player, Favourite এবং Firebase Authentication।
- `README.md` — বাংলা সেটআপ নির্দেশিকা।

## ৮. গুরুত্বপূর্ণ নিরাপত্তা ও Free ব্যবহারের কথা

- Firebase Web Config-এর API Key ওয়েব অ্যাপে ব্যবহারের জন্য তৈরি; তবুও Google Cloud Console-এ API Key-তে Website Referrer Restriction এবং প্রয়োজনীয় API Restriction সেট করা ভালো। কোনো Service Account Private Key বা Admin SDK Secret কখনো ওয়েবসাইটে রাখবেন না।
- Google ও Email/Password Authentication-এর জন্য Firebase-এর বর্তমান Plan/Usage Limits প্রযোজ্য। Phone OTP যুক্ত করা হয়নি, কারণ SMS পাঠালে খরচ হতে পারে।
- এই আপডেট Front-end Authentication যুক্ত করে। Music Upload, User Database/Rules এবং Licensed Music Streaming Server আলাদা করে তৈরি করতে হবে।
