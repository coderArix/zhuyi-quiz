

const API_origin = window.location.origin //最新版本，这里不需要改了（跟随访问地址自动变化，换服务器不用改代码）
// 接口地址：
//   80 端口访问（正式环境）→ nginx 反代到 3000 端口，接口同源，不带端口
//   其他端口访问（本地/调试）→ 直连同主机的 3000 端口
let API_BASE = (window.location.port === '' || window.location.port === '80')
    ? API_origin
    : API_origin.replace(/:\d+$/, '') + ':3000';

const shopUrl = 'https://xhslink.com/m/63GtR8abun3' //店铺的链接，如果你不想给单个测试量表设置单独的测试链接，可以同意设置为店铺链接
let inputCode = '' //兑换码
let UrlnoAd = false //是否要加入广告
let rowserFingerprint = '';//浏览器指纹，每个用户的唯一固定标识
// 定义用于localStorage的键名
const STORAGE_KEY = 'tongyong_code_expiry'; //通用兑换码过期时间
/**
 * 检查用户是否在三天内完成过验证
 * @returns {boolean} true-在有效期内，无需验证；false-需要验证
 */
function checkVerificationStatus() {
    const savedExpiry = localStorage.getItem(STORAGE_KEY);
    const now = Date.now();

    // 如果存在存储的时间戳，并且当前时间小于它，说明在有效期内
    if (savedExpiry && now < parseInt(savedExpiry)) {
        console.log('验证状态有效，跳过验证。');
        return true;
    }
    // 否则，需要验证
    console.log('需要重新进行验证码兑换。');
    return false;
}

/**
 * 通用兑换码，将过期时间存在本地，减少接口调用
 * 在用户成功兑换验证码后调用，将过期时间存入本地
 */
function saveVerificationSuccess() {
    const threeDaysInMs = 3 * 24 * 60 * 60 * 1000;
    const expiryTimestamp = Date.now() + threeDaysInMs;

    localStorage.setItem(STORAGE_KEY, expiryTimestamp.toString());
    console.log('验证成功时间已记录，有效期为3天。');
}
//创建兑换码弹窗
function createCode(url) {
    url = url || shopUrl
    let htmlString = `<div id="authModalNew" class="auth-modal hidden">
        <div class="auth-modal__content">
            <div class="auth-modal__header">
            <h3>需要授权码</h3>
            <button id="closeModalNew" class="auth-modal__close">×</button>
            </div>
            <div class="auth-modal__body">
            <div class="auth-icon">🔑</div>
            <p class="auth-description">使用本测评需要授权码激活</p>
            
            
            <div class="input-section">
                <input 
                    type="text" 
                    id="codeInputNew" 
                    placeholder="请输入授权码" 
                    class="auth-input"
                    value="${inputCode}"
                />
                <button class="verify-btn" data-action="verify" id="newVerify">验证授权码</button>
            </div>
                
            </div>
            
        </div>
    </div>`
    document.body.insertAdjacentHTML('beforeend', htmlString);
    verifyInit()
}

//创建兑换码弹窗(废弃)
function createCode_feiqi(url) {
    url = url || shopUrl
    let htmlString = `<div id="authModalNew" class="auth-modal hidden">
        <div class="auth-modal__content">
            <div class="auth-modal__header">
            <h3>需要授权码</h3>
            <button id="closeModalNew" class="auth-modal__close">×</button>
            </div>
            <div class="auth-modal__body">
            <div class="auth-icon">🔑</div>
            <p class="auth-description">使用本测评需要授权码激活</p>
            <div class="platform-section">
                <div class="platform-title">
                <span class="platform-icon">💎</span> 请选择以下平台获取授权码:
                </div>
                <div class="platform-buttons">
                <a class="platform-btn platform-logo" href="${url}" target="_bank">📕获取授权码</a>
                </div>
            </div>
            
            
            <div class="input-section">
                <input 
                    type="text" 
                    id="codeInputNew" 
                    placeholder="请输入授权码" 
                    class="auth-input"
                    value="${inputCode}"
                />
                <button class="verify-btn" data-action="verify" id="newVerify">验证授权码</button>
            </div>
                
            </div>
            
        </div>
    </div>`
    document.body.insertAdjacentHTML('beforeend', htmlString);
    verifyInit()
}

//生成弱提示框
function createTips(content, time = 2000) {
    var htmlString = `<div class="common-tips-box">
        <div class="common-tips-content">
            ${content}
        </div>
    </div>`
    document.body.insertAdjacentHTML('beforeend', htmlString);
    setTimeout(() => {
        document.querySelector('.common-tips-box').remove()
    }, 2000)
}


// 创建二次确认弹窗
function createConfirm({title, content, callback}) {
    var htmlString = `<div class="common-confirm-box" id="confirmBox">
        <div class="common-confirm-content-box" id="confirmContent">
            <div class="common-confirm-title">${title || '温馨提示'}</div>
            <div class="common-confirm-content">${content || ''}</div>
            <div class="common-confirm-btns">
                <div class="common-confirm-btn cancel" id="confirmNo">取消</div>
                <div class="common-confirm-btn sure" id="confirmYes">确定</div>
            </div>
        </div>`
    document.body.insertAdjacentHTML('beforeend', htmlString);
    document.getElementById('confirmYes').onclick = function() {
        callback()
        document.querySelector('.common-confirm-box').remove()
    }
    document.getElementById('confirmNo').onclick = function() {
        document.querySelector('.common-confirm-box').remove()
    }
    document.getElementById('confirmBox').onclick = function() {
        document.querySelector('.common-confirm-box').remove()
    }
    document.getElementById('confirmContent').onclick = function(event) {
        event.stopPropagation()
        return false
    }
    
}



//创建Verify以后的初始化
function verifyInit() {
    const authModalNew = document.getElementById('authModalNew')
    const newVerify = document.getElementById('newVerify')
    const closeModalNew = document.getElementById('closeModalNew')
    const codeInputNew = document.getElementById('codeInputNew')
    
    //点击兑换按钮
    newVerify.onclick = function() {
        const code = codeInputNew.value.trim().toUpperCase();
        initFun.btnFun(code, { closeModal })
    }
    // 回车触发验证
    codeInputNew.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            newVerify.click();
        }
    });
    //关闭模态框
    closeModalNew.onclick = function() {
        closeModal()
    }
    function closeModal() {
        authModalNew.classList.add('hidden');
    }
}


//当url上面有code的时候，直接验证
function urlHaveCode() {
    const code = new URLSearchParams(window.location.search).get('code')
    const noAd = new URLSearchParams(window.location.search).get('noAd')
    
    if (code) {
        inputCode = code
    }
    if (noAd) {
        UrlnoAd = noAd
    }
}

urlHaveCode()

//生成未选择的框
function setNoCheck(num) {
    console.log(num)
    const noCheck = document.getElementById('noCheck')
    noCheck.innerHTML = `
        <div class="no-check-title">查看是否有未填写的题目<span class="noCheck-open-close" id="noCheckOpenClose">展开</span></div>
    `

    const noCheckBox = document.createElement('div')
    
    noCheckBox.classList.add(['no-check-box'])
    noCheckBox.classList.add('close')
    noCheckBox.id = 'noCheckBox'
    let noCheckItemStr = ''
    for(let i = 0; i < num; i++) {
        noCheckItemStr += `
            <div class="no-check-item" data-index="${i}">${i + 1}</div>
        `
    }
    noCheckBox.innerHTML = noCheckItemStr
    noCheck.appendChild(noCheckBox)

    document.getElementById('noCheckOpenClose').addEventListener('click', function(e) { 
        console.log('sdf')
        if(noCheckBox.classList.value.indexOf('close') > -1) {
            noCheckBox.classList.remove('close')
            e.target.innerHTML = '收起'
        } else {
            noCheckBox.classList.add('close')
            e.target.innerHTML = '展开'
        }
    })
}

//设置item的样式
function setItemClass(index) { 
    // console.log(index)
    const noCheckBox_ = document.getElementById('noCheckBox')
    const thirdChild = noCheckBox_.children[index];
    thirdChild.classList.add('active'); 
}

//跳转到相对应的题目
function gotoItem(fun_) {
    document.getElementById('noCheckBox').addEventListener('click', function(event) {
        removeSiblingClass(event.target)
        event.target.classList.add('hover')
        let index = Number(event.target.getAttribute('data-index'))
        fun_(index)
    })
}

//移除兄弟元素的hover类
function removeSiblingClass(currentElement) {
    const parent = currentElement.parentNode;
    const allChildren = Array.from(parent.children);

    const siblings = allChildren.filter(child => child !== currentElement);

    siblings.forEach(sibling => {
        sibling.classList.remove('hover'); // 移除类
    });
}


/*
    code:验证码
    url: 小红书商品地址
    times：缓存的时间，默认是天
    title: 项目的名称
    path: 验证通过后跳转的量表测试页面,
    success: 验证通过后的处理逻辑
*/
function init({ url, title, path, type, success }) {
    createCode(url)
    return {
        startTest() {
            // document.getElementById('authModalNew').classList.remove('hidden');
            // if(inputCode) {
            //     createTips('已自动填入授权码，请点击下方“验证授权码”按钮进行测试', 4000)
            // }

            if(inputCode) {
                initFun.btnFun(inputCode, )
            } else {
                document.getElementById('authModalNew').classList.remove('hidden');
            }
        },

        gotoIndex() {//如果缓存中没有储存数据，但是又在答题页，强制回到首页
            if (type) {
                const localType = localStorage.getItem(type)
                if (!localType) {
                    window.location.href = path;
                }
            }
        },
        async btnFun(val_, fun_ = {}, serverId) {
            
            serverId = serverId || 'xmy'
            let val = val_?.toUpperCase()
            // const deviceId = localStorage.getItem(`${serverId}_${type}_deviceId`) || serverId + '_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now(); //生成浏览器唯一标识

            let createDeviceId = `${serverId}_${type}_${rowserFingerprint}`//通过浏览器指纹生成唯一标识
            if(!rowserFingerprint) {
                createDeviceId = `${serverId}_${type}_${Math.random().toString(36).substr(2, 9)}_${Date.now()}`//如果获取浏览器指纹失败，则调用随机数加时间戳来生成唯一标识
            }
            const deviceId = localStorage.getItem(`${serverId}_${type}_deviceId`) || createDeviceId; 

            if(val?.length === 8 && checkVerificationStatus()) {
                successResult({ val, deviceId, fun_, serverId, success, type, path, title })
                return
            }
            commonLoading(true, '验证中...')
            const response = await fetch(`${API_BASE}/api/redeem/validate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ code: val, deviceId, serverId, testType: type, title })
            });
            commonLoading(false)

            const result = await response.json();
            if (result.success) {

                successResult({ val, deviceId, fun_, serverId, success, type, path, title })
                if(val?.length === 8) {
                    saveVerificationSuccess()
                }
            } else {
                if(UrlnoAd == 1) {
                    alert(result.message + '请重新购买' )
                } else {
                    const valUse = localStorage.getItem(val);
                    let content = result.message + '，是否前去购买' + title
                    if(result.errorCode === "INVALID_USE" && valUse) {
                        content = `授权码 “${val}” 已被用在【${valUse}】上，如需测试【${title}】，可在店铺重新购买！`
                    }
                    if(result.message === '兑换码格式错误') {
                        content = `授权码 “${val}” 格式错误，我们的授权码通常是6位或者8位字符组成，请检查后重新输入。`
                    }
                    if(result.message === '请提供兑换码') {
                        content = `请提供兑换码！`
                    }
                    document.getElementById('authModalNew').classList.remove('hidden');
                    createConfirm({
                        content,
                        callback: function() {
console.log('点击确定')
                        }
                    })
                }
                
            }
        }
    }
}
let userType = ''
//打开验证弹窗
function startTest_(type = '') {
    console.log('dsfsdf')
    userType = type
    initFun.startTest()
}

function successResult({ val, fun_, serverId, deviceId, success, type, path, title }) {
    localStorage.setItem(`${serverId}_${type}_deviceId`, deviceId);
    localStorage.setItem(val, title); //验证码使用了什么测试量表，缓存下来


    //关闭验证弹窗
    if (fun_.closeModal) {
        fun_.closeModal()
    }
    //跳转到测试页
    if(success) {
        success(userType)
    }

    const obj = {
        type,
        code: val,
    }
    if (type) {
        localStorage.setItem(type, JSON.stringify(obj))
    }
    if (path) {
        window.location.href = path;
    }
}

//生成弱提示框
function showTip(content, time = 2000) {
    var htmlString = `<div class="common-tips-box">
        <div class="common-tips-content">
            ${content}
        </div>
    </div>`
    document.body.insertAdjacentHTML('beforeend', htmlString);
    setTimeout(() => {
        document.querySelector('.common-tips-box').remove()
    }, 2000)
}
//线条波浪效果-加载中的图标
function createWaveLoader(color = '#fd3397') {
    return `
    <svg width="60" height="30" viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="15" width="8" height="10" rx="2" fill="${color}">
            <animate attributeName="height" values="10;20;10" dur="1s" repeatCount="indefinite" begin="0s"/>
        </rect>
        <rect x="15" y="10" width="8" height="20" rx="2" fill="${color}">
            <animate attributeName="height" values="20;10;20" dur="1s" repeatCount="indefinite" begin="0.2s"/>
        </rect>
        <rect x="30" y="5" width="8" height="25" rx="2" fill="${color}">
            <animate attributeName="height" values="30;15;30" dur="1s" repeatCount="indefinite" begin="0.4s"/>
        </rect>
        <rect x="45" y="10" width="8" height="20" rx="2" fill="${color}">
            <animate attributeName="height" values="20;10;20" dur="1s" repeatCount="indefinite" begin="0.6s"/>
        </rect>
        <rect x="60" y="15" width="8" height="10" rx="2" fill="${color}">
            <animate attributeName="height" values="10;20;10" dur="1s" repeatCount="indefinite" begin="0.8s"/>
        </rect>
    </svg>
    `;
}
//生成加载中提示框
function commonLoading(isShow, content = '加载中...') {
    if(isShow === false && document.querySelector('.common-loading-box')) {
        document.querySelector('.common-loading-box').remove()
    } else {
        var htmlString = `<div class="common-loading-box">
            <div class="common-loading-content">
            ${createWaveLoader()}
                <div class="common-loading-text">${content}</div>
                
            </div>
        </div>`
        document.body.insertAdjacentHTML('beforeend', htmlString);
    }
}

/**
 * 生成浏览器指纹ID
 * @param {Object} options - 配置选项
 * @param {boolean} options.quickMode - 是否使用快速模式（默认false）
 * @param {number} options.hashLength - 哈希长度（默认16）
 * @param {boolean} options.includeVolatile - 是否包含易变特征（默认false）
 * @returns {Promise<string>} 指纹ID
 */
async function generateBrowserFingerprint(options = {}) {
    const {
        quickMode = false,
        hashLength = 16,
        includeVolatile = false
    } = options;

    try {
        // 收集浏览器特征
        const components = quickMode 
            ? await collectQuickComponents(includeVolatile)
            : await collectFullComponents(includeVolatile);

        // 生成哈希ID
        const fullFingerprint = await generateHash(JSON.stringify(components));
        return fullFingerprint.substring(0, hashLength);

    } catch (error) {
        console.warn('生成浏览器指纹失败:', error);
        // 降级方案：使用基础特征
        return generateFallbackFingerprint();
    }
}

/**
 * 收集完整特征组件
 */
async function collectFullComponents(includeVolatile = false) {
    const components = {};

    // 基础信息（相对稳定）
    components.ua = navigator.userAgent;
    components.plat = navigator.platform;
    components.lang = navigator.language;
    components.langs = navigator.languages?.join(',');
    
    // 屏幕信息（中等稳定）
    components.scr = `${screen.width}x${screen.height}`;
    components.cd = screen.colorDepth;
    components.pd = screen.pixelDepth;
    
    // 硬件信息（相对稳定）
    components.hc = navigator.hardwareConcurrency || 0;
    components.dm = navigator.deviceMemory || 0;
    components.mtp = navigator.maxTouchPoints || 0;
    
    // 时区信息（易变）
    if (includeVolatile) {
        components.tz = new Date().getTimezoneOffset();
        components.tzName = Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
    
    // Canvas指纹（高稳定）
    components.canvas = await getCanvasFingerprint();
    
    // WebGL指纹（高稳定）
    const webglInfo = await getWebGLFingerprint();
    components.webglVendor = webglInfo.vendor;
    components.webglRenderer = webglInfo.renderer;
    
    // 音频指纹（高稳定）
    components.audio = await getAudioFingerprint();
    
    // 字体指纹（中等稳定）
    components.fonts = await getFontFingerprint();
    
    // User-Agent补充信息
    components.uaExtra = getUAExtraInfo();

    return components;
}

/**
 * 收集快速特征组件（性能优化）
 */
async function collectQuickComponents(includeVolatile = false) {
    const components = {};
    
    // 核心稳定特征
    components.ua = navigator.userAgent;
    components.plat = navigator.platform;
    components.scr = `${screen.width}x${screen.height}`;
    components.hc = navigator.hardwareConcurrency || 0;
    components.canvas = await getCanvasFingerprint();
    
    // 可选易变特征
    if (includeVolatile) {
        components.lang = navigator.language;
        components.tz = new Date().getTimezoneOffset();
    }
    
    return components;
}

/**
 * Canvas指纹生成
 */
async function getCanvasFingerprint() {
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // 绘制复杂图形提高独特性
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial, Microsoft YaHei';
        ctx.fillStyle = '#f60';
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = '#069';
        ctx.fillText('浏览器指纹测试 你好!', 2, 15);
        ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
        ctx.fillText('浏览器指纹测试 你好!', 4, 17);
        
        return canvas.toDataURL().substring(22, 100); // 取部分数据减少长度
        
    } catch (error) {
        return 'canvas_error';
    }
}

/**
 * WebGL指纹生成
 */
async function getWebGLFingerprint() {
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        
        if (!gl) return { vendor: 'no_webgl', renderer: 'no_webgl' };
        
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        const vendor = debugInfo ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
        const renderer = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        
        return {
            vendor: vendor || 'unknown',
            renderer: renderer || 'unknown'
        };
        
    } catch (error) {
        return { vendor: 'webgl_error', renderer: 'webgl_error' };
    }
}

/**
 * 音频指纹生成
 */
async function getAudioFingerprint() {
    return new Promise((resolve) => {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) {
                resolve('no_audio_context');
                return;
            }
            
            const audioContext = new AudioContext();
            const oscillator = audioContext.createOscillator();
            const analyser = audioContext.createAnalyser();
            
            oscillator.connect(analyser);
            analyser.connect(audioContext.destination);
            oscillator.start();
            
            setTimeout(() => {
                const data = new Float32Array(analyser.frequencyBinCount);
                analyser.getFloatFrequencyData(data);
                
                let sum = 0;
                for (let i = 0; i < data.length; i++) {
                    sum += Math.abs(data[i]);
                }
                
                oscillator.stop();
                audioContext.close();
                resolve(sum.toString().substring(0, 10));
                
            }, 50);
            
        } catch (error) {
            resolve('audio_error');
        }
    });
}

/**
 * 字体指纹生成
 */
async function getFontFingerprint() {
    const testFonts = [
        'Arial', 'Arial Black', 'Comic Sans MS', 'Courier New',
        'Georgia', 'Impact', 'Times New Roman', 'Microsoft YaHei',
        'SimSun', 'SimHei', 'KaiTi', 'FangSong', 'STHeiti', 'STKaiti'
    ];
    
    const availableFonts = [];
    
    for (const font of testFonts) {
        if (await checkFontAvailable(font)) {
            availableFonts.push(font);
        }
    }
    
    return availableFonts.join(',');
}

/**
 * 检查字体是否可用
 */
async function checkFontAvailable(font) {
    return new Promise((resolve) => {
        const testString = 'mmmmmmmmmmlli';
        const testSize = '72px';
        const baseFonts = 'Arial, sans-serif';
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        // 测量基础字体宽度
        context.font = testSize + ' ' + baseFonts;
        const baseWidth = context.measureText(testString).width;
        
        // 测量目标字体宽度
        context.font = testSize + " '" + font + "', " + baseFonts;
        const testWidth = context.measureText(testString).width;
        
        resolve(Math.abs(baseWidth - testWidth) > 1);
    });
}

/**
 * 获取User-Agent额外信息
 */
function getUAExtraInfo() {
    const ua = navigator.userAgent.toLowerCase();
    const info = [];
    
    if (ua.includes('chrome')) info.push('chrome');
    if (ua.includes('firefox')) info.push('firefox');
    if (ua.includes('safari')) info.push('safari');
    if (ua.includes('edge')) info.push('edge');
    if (ua.includes('mobile')) info.push('mobile');
    if (ua.includes('android')) info.push('android');
    if (ua.includes('iphone')) info.push('iphone');
    
    return info.join(',');
}

/**
 * 生成哈希值
 */
async function generateHash(data) {
    try {
        const encoder = new TextEncoder();
        const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(data));
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (error) {
        // 降级方案：简单哈希
        return simpleHash(data);
    }
}

/**
 * 简单哈希降级方案
 */
function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
}

/**
 * 降级指纹方案
 */
function generateFallbackFingerprint() {
    const baseInfo = [
        navigator.userAgent,
        navigator.platform,
        navigator.language,
        screen.width + 'x' + screen.height
    ].join('|');
    
    return simpleHash(baseInfo).substring(0, 16);
}

/**
 * 使用示例
 */
// 基本使用
// generateBrowserFingerprint().then(fingerprint => {
//     console.log('浏览器指纹ID:', fingerprint);
    
//     // 发送到后端
//     // fetch('/api/track', {
//     //     method: 'POST',
//     //     headers: { 'Content-Type': 'application/json' },
//     //     body: JSON.stringify({ fingerprint })
//     // });
// });

// 快速模式
// generateBrowserFingerprint({ quickMode: true }).then(fp => {
//     console.log('快速指纹:', fp);
// });

// 包含易变特征
generateBrowserFingerprint({ 
    quickMode: false,        // 使用完整特征
    includeVolatile: false,  // 排除易变特征
    hashLength: 16
}).then(fp => {
    rowserFingerprint = fp;
    // console.log('完整指纹:', rowserFingerprint);
});