# M-Music — বাংলা সেটআপ নির্দেশিকা

এটি M-Music-এর Starter Website। এতে Home, Search, Library, Profile, Bottom Navigation, Music Player, বাম পাশে Premium রঙিন M-Music নাম এবং ডান পাশে ব্যবহারকারীর Welcome বার্তা রয়েছে। Google Login চালু করতে Firebase সেটআপ করতে হবে।

## ১. ZIP থেকে ফাইল বের করুন

ZIP ফাইল Extract করলে `index.html`, `style.css`, `script.js` এবং `README.md` পাবেন।

## ২. GitHub-এ আপডেট করুন

1. আপনার GitHub Repository `m-music` খুলুন।
2. পুরোনো `index.html`, `style.css`, `script.js` এবং `README.md` ফাইল Replace করুন।
3. নতুন ফাইলগুলো Upload করুন।
4. **Commit changes** চাপুন।
5. GitHub Pages আপডেট প্রকাশ করতে কয়েক মিনিট অপেক্ষা করুন।

## ৩. Header-এর ডিজাইন

- বাম পাশে রঙিন Premium `M-Music` নাম ও M আইকন থাকবে।
- ডান পাশে `Hi, User 👋` এবং `Welcome to M-Music` দেখা যাবে।
- Google দিয়ে Login করলে `User`-এর জায়গায় Google Account-এর নাম দেখাবে।
- Welcome অংশে চাপ দিলে Profile পেজ খুলবে।

## ৪. Back বাটন

Home পেজে Back বাটন দেখানো হবে না। Search, Library বা Profile পেজে গেলে Back বাটন দেখা যাবে।

## ৫. Google Login চালু করার নিয়ম

1. https://console.firebase.google.com/ খুলে একটি Firebase Project তৈরি করুন।
2. Project-এ একটি Web App যোগ করুন।
3. **Authentication → Sign-in method** থেকে Google Provider Enable করুন।
4. **Authentication → Settings → Authorized domains**-এ `spsoumya24.github.io` যোগ করুন।
5. Firebase Web App-এর Config কপি করুন।
6. `script.js` ফাইলের শুরুতে `firebaseConfig` অংশে নিজের `apiKey`, `authDomain`, `projectId` ও `appId` বসান।
7. পরিবর্তিত `script.js` GitHub-এ Upload করে Commit করুন।

Firebase Config না বসানো পর্যন্ত Google Login কাজ করবে না। শুধু বাটন দেখালেই Login চালু হয় না।

## ৬. নিজের গান যোগ করার নিয়ম

1. Repository-তে `audio` নামে একটি Folder তৈরি করুন।
2. নিজের তৈরি বা Streaming-এর অনুমতি আছে এমন MP3 ফাইল Upload করুন।
3. `script.js`-এর `tracks` তালিকায় গানের `src`-এ ফাইলের ঠিকানা লিখুন। উদাহরণ: `audio/my-song.mp3`
4. গানের `title`, `artist` ও `symbol` নিজের মতো বদলান।

অনুমতি ছাড়া বাণিজ্যিক Copyright গান Upload বা Stream করবেন না।

## ৭. ফাইলগুলোর কাজ

- `index.html` — ওয়েবসাইটের কাঠামো ও পেজ।
- `style.css` — রং, ডিজাইন ও মোবাইল Layout।
- `script.js` — Navigation, Search, Player, Favourite ও Google Login।
- `README.md` — বাংলা সেটআপ নির্দেশিকা।

এটি এখন Front-end Starter। নিরাপদ Music Upload, পূর্ণ User Database, Licensed Music Catalogue এবং Production Streaming Server পরের ধাপে তৈরি করতে হবে।
