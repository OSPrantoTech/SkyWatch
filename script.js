/**
 * SkyWatch - Full JavaScript Logic
 * Features: PWA Notification, Wind Chill vs Heat Index (20°C Limit), In-depth Analysis
 */

// ১. সার্ভিস ওয়ার্কার রেজিস্টার করা (নোটিফিকেশন পিনের জন্য)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker Registered'))
            .catch(err => console.log('Registration Failed', err));
    });
}

// ২. চাঁদের বয়স বের করার ফাংশন (জ্যোতির্বিজ্ঞান লজিক)
function getMoonAge() {
    const synodicMonthSeconds = 2551443;
    const newMoon = new Date('1970-01-07T20:35:00Z');
    const elapsedSeconds = (Date.now() - newMoon.getTime()) / 1000;
    const ageDays = ((elapsedSeconds % synodicMonthSeconds) + synodicMonthSeconds) % synodicMonthSeconds / 86400;
    return Math.floor(ageDays) + 1;
}

// ৩. লোকেশন অ্যাড্রেস বের করার ফাংশন
async function fetchAddress(lat, lon) {
    try {
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=bn`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.locality || data.city || "আপনার এলাকা";
    } catch (e) {
        console.error("Error fetching address:", e);
        return "লোকেশন পাওয়া গেছে";
    }
}

// ৪. ইন-ডেপথ বিশ্লেষণের HTML জেনারেটর (বিস্তারিত ব্যাখ্যাসহ)
function generateInDepthAnalysis(cur, finalFeels, rain, dewPoint, uv) {
    const temp = Math.round(cur.air_temperature);
    const cloud = Number.isFinite(cur.cloud_area_fraction) ? cur.cloud_area_fraction : 0;
    const pressure = Number.isFinite(cur.air_pressure_at_sea_level) ? cur.air_pressure_at_sea_level : null;
    const moonAge = getMoonAge();

    // মেঘের অবস্থার ব্যাখ্যা
    let cloudDesc = cloud < 20 ? "আকাশ একদম পরিষ্কার" : cloud < 70 ? "আকাশ আংশিক মেঘলা" : "আকাশ পুরোপুরি মেঘাচ্ছন্ন";
    
    // শিশিরাঙ্ক ও অস্বস্তির ব্যাখ্যা
    let comfortDesc = dewPoint > 21 ? "বাতাসে জলীয় বাষ্প বেশি থাকায় ভ্যাপসা গরম লাগতে পারে।" : "বাতাস বেশ আরামদায়ক।";
    
    // বায়ুচাপের ব্যাখ্যা
    let pressureDesc = pressure === null
        ? "বায়ুচাপের তথ্য পাওয়া যায়নি।"
        : pressure < 1005 ? "বায়ুচাপ কম, বৃষ্টির সম্ভাবনা আছে।" : "বায়ুচাপ স্বাভাবিক, স্থিতিশীল আবহাওয়া।";

    // UV সতর্কবার্তা
    let uvDesc = uv < 3 ? "নিরাপদ" : uv < 6 ? "মাঝারি (ছাতা ব্যবহার করুন)" : "তীব্র (সরাসরি রোদ এড়িয়ে চলুন)";

    return `
    <div class="explanation-box">
        <h4><i class="fas fa-microscope"></i> সহজ ভাষায় বিশ্লেষণ:</h4>
        
        <p><strong>১. মেঘ ও আকাশ:</strong> বর্তমানে ${cloudDesc} (${cloud}%)। ${cloud > 80 ? "বৃষ্টির জন্য প্রস্তুত থাকুন।" : "রোদের উজ্জ্বলতা বজায় থাকবে।"}</p>
        
        <p><strong>২. বায়ুচাপ:</strong> বর্তমানে বায়ুচাপ ${pressure} hPa। ${pressureDesc}</p>
        
        <p><strong>৩. UV ইনডেক্স:</strong> সূর্যের অতিবেগুনি রশ্মির তীব্রতা ${uv} অর্থাৎ এটি ${uvDesc}।</p>
        
        <p><strong>৪. বৃষ্টিপাত:</strong> বর্তমানে ${rain > 0 ? `প্রতি ঘণ্টায় ${rain}mm বৃষ্টি হচ্ছে বা হওয়ার সম্ভাবনা আছে।` : "বর্তমানে বৃষ্টির কোনো সম্ভাবনা নেই।"}</p>
        
        <p><strong>৫. শিশিরাঙ্ক ও আরাম:</strong> শিশিরাঙ্ক ${dewPoint}°C। ${comfortDesc}</p>
        
        <p><strong>৬. চাঁদের দশা:</strong> আজ চাঁদের বয়স ${moonAge} দিন। ${moonAge > 13 && moonAge < 17 ? "আজ পূর্ণিমার কাছাকাছি সময়, আকাশ বেশ উজ্জ্বল থাকবে।" : moonAge > 27 || moonAge < 3 ? "আজ অমাবস্যার কাছাকাছি সময়।" : "চাঁদ আংশিক দৃশ্যমান।"}</p>
    </div>`;
}

// ৫. নোটিফিকেশন প্যানেলে পিন করার ফাংশন
async function pinWeatherNotification(temp, feelsLike, address) {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
        sendToSW(temp, feelsLike, address);
    } else {
        const permission = await Notification.requestPermission();
        if (permission === "granted") sendToSW(temp, feelsLike, address);
    }
}

function sendToSW(temp, feelsLike, address) {
    navigator.serviceWorker.ready.then(reg => {
        reg.showNotification(`SkyWatch: ${temp}°C`, {
            body: `অনুভূত হচ্ছে: ${feelsLike}°C | ${address}`,
            tag: 'live-weather',
            ongoing: true, // পিন করে রাখার জন্য
            icon: 'logo.png',
            badge: 'logo.png'
        });
    });
}

// ৬. মূল আপডেট ফাংশন
async function updateSkyWatch(lat, lon) {
    try {
        const address = await fetchAddress(lat, lon);
        const locationDisplay = document.getElementById('location-display');
        locationDisplay.replaceChildren();
        const locationIcon = document.createElement('i');
        locationIcon.className = 'fas fa-map-marker-alt';
        locationDisplay.append(locationIcon, document.createTextNode(` ${address}`));

        const weatherRes = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`, {
            headers: { Accept: 'application/json' }
        });
        if (!weatherRes.ok) throw new Error(`Weather API error: ${weatherRes.status}`);
        const data = await weatherRes.json();
        const timeseries = data.properties.timeseries;
        if (!Array.isArray(timeseries) || timeseries.length === 0) {
            throw new Error('Weather API returned no forecast data');
        }

        const sunRes = await fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lon}&formatted=0`);
        if (!sunRes.ok) throw new Error(`Sun API error: ${sunRes.status}`);
        const sunData = await sunRes.json();
        const hasSunTimes = sunData.status === 'OK' && sunData.results;

        const cur = timeseries[0].data.instant.details;
        const rawTemp = cur.air_temperature;
        const hum = cur.relative_humidity;
        const windKmh = (cur.wind_speed || 0) * 3.6;
        if (!Number.isFinite(rawTemp) || !Number.isFinite(hum)) {
            throw new Error('Weather API returned incomplete current conditions');
        }

        // --- সংশোধিত লজিক: ২০°C লিমিট সেট করা হয়েছে ---
        let feelsLike = rawTemp <= 20 
            ? 13.12 + 0.6215 * rawTemp - 11.37 * Math.pow(windKmh, 0.16) + 0.3965 * rawTemp * Math.pow(windKmh, 0.16)
            : rawTemp + 0.33 * ((hum/100) * 6.105 * Math.exp(17.27 * rawTemp / (237.7 + rawTemp))) - 4.0;
        
        const finalTemp = Math.round(rawTemp);
        const finalFeels = Math.round(feelsLike);
        const uv = Number.isFinite(cur.ultraviolet_index_clear_sky) ? cur.ultraviolet_index_clear_sky : 0;
        const rain = timeseries[0].data.next_1_hours && Number.isFinite(timeseries[0].data.next_1_hours.details.precipitation_amount)
            ? timeseries[0].data.next_1_hours.details.precipitation_amount
            : 0;
        const fTime = (iso) => {
            if (!iso) return 'তথ্য নেই';
            const date = new Date(iso);
            return Number.isNaN(date.getTime())
                ? 'তথ্য নেই'
                : date.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
        };

        let dewPoint = Math.round(Number.isFinite(cur.dew_point_temperature)
            ? cur.dew_point_temperature
            : rawTemp - (100 - hum) / 5);

        // UI আপডেট: weather-main
        document.getElementById('weather-main').innerHTML = `
            <span class="temp-val">${finalTemp}°C</span>
            <p class="feel-text">অনূভূত হচ্ছে: ${finalFeels}°C</p>
        `;

        // গ্রিড আপডেট (৮টি আইটেম)
        document.getElementById('weather-details').innerHTML = `
            <div class="detail-item"><i class="fas fa-cloud"></i> মেঘ: ${Number.isFinite(cur.cloud_area_fraction) ? cur.cloud_area_fraction : 'তথ্য নেই'}${Number.isFinite(cur.cloud_area_fraction) ? '%' : ''}</div>
            <div class="detail-item"><i class="fas fa-gauge-high"></i> বায়ুচাপ: ${Number.isFinite(cur.air_pressure_at_sea_level) ? cur.air_pressure_at_sea_level + 'hPa' : 'তথ্য নেই'}</div>
            <div class="detail-item"><i class="fas fa-sun"></i> UV ইনডেক্স: ${uv}</div>
            <div class="detail-item"><i class="fas fa-droplet"></i> বৃষ্টিপাত: ${rain}mm</div>
            <div class="detail-item"><i class="fas fa-tint"></i> শিশিরাঙ্ক: ${dewPoint}°C</div>
            <div class="detail-item"><i class="fas fa-moon"></i> চাঁদের বয়স: ${getMoonAge()} দিন</div>
            <div class="detail-item"><i class="fas fa-sun"></i> সূর্যোদয়: ${hasSunTimes ? fTime(sunData.results.sunrise) : 'তথ্য নেই'}</div>
            <div class="detail-item"><i class="fas fa-mountain-sun"></i> সূর্যাস্ত: ${hasSunTimes ? fTime(sunData.results.sunset) : 'তথ্য নেই'}</div>
        `;

        // ইন-ডেপথ ডিটেইলস আপডেট
        document.getElementById('weather-explain').innerHTML = generateInDepthAnalysis(cur, finalFeels, rain, dewPoint, uv);
        
        // টিপস সেকশন
        document.getElementById('weather-tip').innerHTML = `<strong>💡 টিপস:</strong> ${finalTemp < 20 ? "আবহাওয়া শীতল, হালকা জ্যাকেট বা চাদর সাথে রাখুন।" : "সুতি পোশাক পরুন এবং শরীর হাইড্রেটেড রাখুন।"}`;

        // নোটিফিকেশন আপডেট
        pinWeatherNotification(finalTemp, finalFeels, address);

        // ফোরকাস্ট স্লাইডার (Hourly)
        let hourlyHtml = '';
        for(let i=1; i < timeseries.length && i <= 24; i++) {
            const hData = timeseries[i];
            const hDate = new Date(hData.time);
            const hTime = Number.isNaN(hDate.getTime()) ? 'তথ্য নেই' : hDate.getHours() + ":00";
            const hTemp = hData.data.instant.details.air_temperature;
            if (!Number.isFinite(hTemp)) continue;
            hourlyHtml += `
                <div class="hourly-item">
                    <span>${hTime}</span><br>
                    <i class="fas fa-cloud-sun" style="color:#facc15"></i><br>
                    <span>${Math.round(hTemp)}°</span>
                </div>`;
        }
        document.getElementById('hourly-forecast').innerHTML = hourlyHtml;

        // ৭ দিনের ফোরকাস্ট
        let dailyData = {};
        timeseries.forEach(item => {
            const date = item.time.split('T')[0];
            const t = item.data.instant.details.air_temperature;
            if (!dailyData[date]) dailyData[date] = { min: t, max: t };
            else {
                if (t < dailyData[date].min) dailyData[date].min = t;
                if (t > dailyData[date].max) dailyData[date].max = t;
            }
        });
        let dailyHtml = '';
        Object.keys(dailyData).sort().slice(0, 7).forEach(date => {
            const dayName = new Date(`${date}T12:00:00`).toLocaleDateString('bn-BD', { weekday: 'long' });
            dailyHtml += `
                <div class="daily-item">
                    <span>${dayName}</span>
                    <span>${Math.round(dailyData[date].min)}° / ${Math.round(dailyData[date].max)}°C</span>
                </div>`;
        });
        document.getElementById('daily-forecast').innerHTML = dailyHtml;

    } catch (e) {
        console.error("Error updating weather:", e);
        if (!navigator.onLine) {
            const locationDisplay = document.getElementById('location-display');
            if (!locationDisplay.innerHTML.includes('অফলাইনে')) {
                locationDisplay.innerHTML += '<br><small style="color: #facc15;">আপনি অফলাইনে আছেন। সর্বশেষ সংরক্ষিত ডেটা দেখানো হচ্ছে।</small>';
            }
        } else {
            document.getElementById('weather-main').innerHTML = "আবহাওয়ার ডেটা লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।";
        }
    }
}

// ইনিশিয়ালাইজেশন
function init() {
    document.getElementById('copyright-year').textContent = new Date().getFullYear();
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => updateSkyWatch(pos.coords.latitude, pos.coords.longitude),
            () => { document.getElementById('weather-main').innerHTML = "অবস্থান অ্যাক্সেস করা যায়নি। অনুগ্রহ করে অবস্থান অনুমতি দিন।"; },
            { enableHighAccuracy: true, timeout: 15000 }
        );
    }
}
init();
