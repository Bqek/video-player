// DOM 元素
const welcomeScreen = document.getElementById('welcome-screen');
const welcomeSelectBtn = document.getElementById('welcome-select-btn');
const videoContainer = document.getElementById('video-container');
const videoPlayer = document.getElementById('video-player');
const centerPlayBtn = document.getElementById('center-play-btn');
const progressPlayBtn = document.getElementById('progress-play-btn');
const centerPlayIcon = centerPlayBtn.querySelector('.play-icon');
const centerPauseIcon = centerPlayBtn.querySelector('.pause-icon');
const progressPlayIcon = progressPlayBtn.querySelector('.play-icon');
const progressPauseIcon = progressPlayBtn.querySelector('.pause-icon');
const progressBar = document.getElementById('progress-bar');
const currentTimeDisplay = document.getElementById('current-time');
const durationDisplay = document.getElementById('duration');
const volumeBtn = document.getElementById('volume-btn');
const volumeSlider = document.getElementById('volume-slider');
const volumeIcon = volumeBtn.querySelector('.volume-icon');
const muteIcon = volumeBtn.querySelector('.mute-icon');

// 标题栏控制
const alwaysOnTopBtn = document.getElementById('always-on-top-btn');
const speedBtn = document.getElementById('speed-btn');
const speedMenu = document.getElementById('speed-menu');
const speedLabel = document.getElementById('speed-label');
const speedOptions = document.querySelectorAll('.speed-option');
const opacityBtn = document.getElementById('opacity-btn');
const opacitySliderContainer = document.getElementById('opacity-slider-container');
const opacitySlider = document.getElementById('opacity-slider');
const opacityLabel = document.getElementById('opacity-label');

// 窗口控制按钮
const minimizeBtn = document.getElementById('minimize-btn');
const maximizeBtn = document.getElementById('maximize-btn');
const closeBtn = document.getElementById('close-btn');

// 状态变量
let isVideoLoaded = false;
let isMouseInWindow = true;
let originalOpacity = 1.0;
let isUserSeeking = false;
let isAlwaysOnTop = false;
let savedVolume = 1.0;

// 工具函数:格式化时间
function formatTime(seconds) {
  if (isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// 选择视频文件
async function selectVideo() {
  const filePath = await window.electronAPI.selectVideo();
  if (filePath) {
    videoPlayer.src = `file://${filePath}`;
    isVideoLoaded = true;
    
    // 切换界面
    welcomeScreen.classList.add('hidden');
    videoContainer.classList.remove('hidden');
  }
}

welcomeSelectBtn.addEventListener('click', selectVideo);

// 播放/暂停控制
function togglePlayPause() {
  if (videoPlayer.paused) {
    videoPlayer.play();
  } else {
    videoPlayer.pause();
  }
}

centerPlayBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  togglePlayPause();
});

progressPlayBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  togglePlayPause();
});

// 旧的 play/pause 监听器已重构到下方 togglePlayPause 逻辑中
// 保持空行，避免语法错误

// 进度条更新
videoPlayer.addEventListener('timeupdate', () => {
  if (!isUserSeeking && videoPlayer.duration) {
    const progress = (videoPlayer.currentTime / videoPlayer.duration) * 100;
    progressBar.value = progress;
    currentTimeDisplay.textContent = formatTime(videoPlayer.currentTime);
  }
});

videoPlayer.addEventListener('loadedmetadata', () => {
  durationDisplay.textContent = formatTime(videoPlayer.duration);
  progressBar.value = 0;
});

// 进度条拖动
progressBar.addEventListener('mousedown', () => {
  isUserSeeking = true;
});

progressBar.addEventListener('mouseup', () => {
  isUserSeeking = false;
});

progressBar.addEventListener('input', (e) => {
  const time = (e.target.value / 100) * videoPlayer.duration;
  videoPlayer.currentTime = time;
  currentTimeDisplay.textContent = formatTime(time);
});

progressBar.addEventListener('change', (e) => {
  const time = (e.target.value / 100) * videoPlayer.duration;
  videoPlayer.currentTime = time;
  isUserSeeking = false;
});

// 窗口置顶
alwaysOnTopBtn.addEventListener('click', async () => {
  isAlwaysOnTop = !isAlwaysOnTop;
  await window.electronAPI.toggleAlwaysOnTop(isAlwaysOnTop);
  
  if (isAlwaysOnTop) {
    alwaysOnTopBtn.classList.add('active');
  } else {
    alwaysOnTopBtn.classList.remove('active');
  }
});

// 播放速度控制
speedBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  speedMenu.classList.toggle('show');
  opacitySliderContainer.classList.remove('show');
});

speedOptions.forEach(option => {
  option.addEventListener('click', (e) => {
    const speed = parseFloat(e.target.dataset.speed);
    videoPlayer.playbackRate = speed;
    speedLabel.textContent = `${speed}x`;
    
    // 更新激活状态
    speedOptions.forEach(opt => opt.classList.remove('active'));
    e.target.classList.add('active');
    
    speedMenu.classList.remove('show');
  });
});

// 透明度控制
opacityBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  opacitySliderContainer.classList.toggle('show');
  speedMenu.classList.remove('show');
});

opacitySlider.addEventListener('input', async (e) => {
  const opacity = e.target.value / 100;
  originalOpacity = opacity;
  await window.electronAPI.setOpacity(opacity);
  opacityLabel.textContent = `${e.target.value}%`;
});

// 音量控制
const volumePopup = document.getElementById('volume-popup');

volumeSlider.addEventListener('input', (e) => {
  const volume = e.target.value / 100;
  videoPlayer.volume = volume;
  savedVolume = volume;
  updateVolumeIcon(volume);
});

volumeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  volumePopup.classList.toggle('show');
  speedMenu.classList.remove('show');
  opacitySliderContainer.classList.remove('show');
});

function updateVolumeIcon(volume) {
  if (volume === 0) {
    volumeIcon.classList.add('hidden');
    muteIcon.classList.remove('hidden');
  } else {
    volumeIcon.classList.remove('hidden');
    muteIcon.classList.add('hidden');
  }
}

// 点击其他地方关闭下拉菜单
document.addEventListener('click', () => {
  speedMenu.classList.remove('show');
  opacitySliderContainer.classList.remove('show');
  volumePopup.classList.remove('show');
});

// UI 元素
const titlebar = document.querySelector('.titlebar');
const progressOverlay = document.querySelector('.progress-overlay');

// 鼠标悬浮/离开交互
// 使用 document 级别监听，确保更准确捕获
let fadeInterval;
let uiHideTimeout;
let playIconTimeout;

// 显示/隐藏 UI
function showUI() {
  titlebar.classList.remove('hidden-ui');
  progressOverlay.classList.remove('hidden-ui');
  document.body.style.cursor = 'default';
}

function hideUI() {
  if (isVideoLoaded && !videoPlayer.paused) {
    titlebar.classList.add('hidden-ui');
    progressOverlay.classList.add('hidden-ui');
    document.body.style.cursor = 'none';
    
    // 同时也隐藏音量/速度菜单
    speedMenu.classList.remove('show');
    opacitySliderContainer.classList.remove('show');
    volumePopup.classList.remove('show');
  }
}

// 瞬时显示播放/暂停图标 (已根据需求移除)
function showCenterPlayIcon(isPlay) {
  // 功能已移除
}

// 鼠标移动时显示 UI
document.addEventListener('mousemove', () => {
  showUI();
  clearTimeout(uiHideTimeout);
  
  // 仅在视频播放时启用自动隐藏计时
  if (isVideoLoaded && !videoPlayer.paused && isMouseInWindow) {
    uiHideTimeout = setTimeout(hideUI, 2000);
  }
});

document.addEventListener('mouseenter', async () => {
  isMouseInWindow = true;
  isWindowHidden = false;
  clearTimeout(mouseLeaveTimeout);
  clearInterval(fadeInterval);
  clearInterval(checkInterval);
  showUI();
  
  // 立即恢复透明度
  await window.electronAPI.setOpacity(originalOpacity);
  
  // 如果有视频且视频已暂停,则播放
  if (isVideoLoaded && videoPlayer.paused) {
    videoPlayer.play();
  }
});

let checkInterval;
let lastWindowCheck = null;
let isDragging = false;
let isWindowHidden = false;

document.addEventListener('mouseleave', async () => {
  isMouseInWindow = false;
  clearTimeout(uiHideTimeout);
  clearInterval(checkInterval);
  
  // 只有在置顶模式下才需要处理隐藏
  if (!isAlwaysOnTop) {
    return;
  }
  
  // 使用轮询检测鼠标位置
  checkInterval = setInterval(async () => {
    try {
      const actuallyInWindow = await window.electronAPI.checkMouseInWindow();
      
      if (actuallyInWindow) {
        // 鼠标在窗口内
        const currentCheck = Date.now();
        if (lastWindowCheck && (currentCheck - lastWindowCheck) < 200) {
          isDragging = true;
        } else {
          isDragging = false;
        }
        lastWindowCheck = currentCheck;
        
        // 如果窗口之前是隐藏的，现在恢复显示
        if (isWindowHidden) {
          isWindowHidden = false;
          // 如果有视频且视频已暂停,则播放
          if (isVideoLoaded && videoPlayer.paused) {
            videoPlayer.play();
          }
        }
        
        // 恢复状态
        isMouseInWindow = true;
        showUI();
        await window.electronAPI.setOpacity(originalOpacity);
        // 继续监测（不清除 interval）
      } else {
        // 鼠标离开了窗口
        if (isDragging) {
          // 如果在拖动，不隐藏，继续监测
          isDragging = false;
          return;
        }
        
        // 如果还没有隐藏，则执行隐藏
        if (!isWindowHidden) {
          isWindowHidden = true;
          isMouseInWindow = false;
          
          // 暂停视频
          if (isVideoLoaded && !videoPlayer.paused) {
            videoPlayer.pause();
          }
          
          // 渐变隐藏动画 (0.3s)
          let currentOpacity = originalOpacity;
          clearInterval(fadeInterval);
          
          fadeInterval = setInterval(async () => {
            currentOpacity -= 0.1;
            if (currentOpacity <= 0.01) {
              currentOpacity = 0.01;
              clearInterval(fadeInterval);
            }
            await window.electronAPI.setOpacity(currentOpacity);
          }, 30);
        }
        // 注意：即使隐藏了，也不清除 checkInterval，继续监测鼠标是否回来
      }
    } catch (e) {
      clearInterval(checkInterval);
    }
  }, 150);
});

// 重写 togglePlayPause 以使用新的图标显示逻辑
videoPlayer.addEventListener('play', () => {
  showCenterPlayIcon(true); // 显示播放图标
  progressPlayIcon.classList.add('hidden');
  progressPauseIcon.classList.remove('hidden');
  
  // 开始自动隐藏计时
  if (isMouseInWindow) {
    clearTimeout(uiHideTimeout);
    uiHideTimeout = setTimeout(hideUI, 2000);
  }
});

videoPlayer.addEventListener('pause', () => {
  showCenterPlayIcon(false); // 显示暂停图标
  progressPlayIcon.classList.remove('hidden');
  progressPauseIcon.classList.add('hidden');
  
  // 暂停时始终显示 UI
  showUI();
  clearTimeout(uiHideTimeout);
});


// 窗口控制
minimizeBtn.addEventListener('click', () => {
  window.electronAPI.minimizeWindow();
});

maximizeBtn.addEventListener('click', async () => {
  await window.electronAPI.maximizeWindow();
});

closeBtn.addEventListener('click', () => {
  window.electronAPI.closeWindow();
});

// 键盘快捷键
document.addEventListener('keydown', (e) => {
  if (!isVideoLoaded) return;
  
  switch(e.code) {
    case 'Space':
      e.preventDefault();
      togglePlayPause();
      break;
    case 'ArrowLeft':
      e.preventDefault();
      videoPlayer.currentTime = Math.max(0, videoPlayer.currentTime - 5);
      break;
    case 'ArrowRight':
      e.preventDefault();
      videoPlayer.currentTime = Math.min(videoPlayer.duration, videoPlayer.currentTime + 5);
      break;
  }
});

// 防止默认拖放行为
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());
