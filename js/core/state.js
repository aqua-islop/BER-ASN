    /**
     * 2. STATE GLOBAL APLIKASI
     */
    const AppState = {
      currentView: 'dashboard',
      packages: [],
      scoreHistory: [],
      packagesTab: 'SKD',
      packageSearchQuery: '',
      packagesSortBy: 'time',    // 'time' | 'name'
      packagesSortOrder: 'desc', // 'asc' | 'desc'
      scoresTab: 'SKD',          // 'SKD' | 'SKB'
      scoresSortBy: 'time',      // 'time' | 'name' | 'score'
      scoresSortOrder: 'desc',   // 'asc' | 'desc'
      pausedExam: null,          // Menyimpan maksimal 1 progres ujian terjeda
      themeBgImage: null,        // Data URL wallpaper kustom
      glassBorders: false,       // Mode border transparan/buram (ON/OFF)
      uploadExamType: 'SKD',
      pendingUpload: null,
      selectedReviewRecord: null,
      reviewFilter: 'ALL',
      reviewSelectedIndex: 0,
      activeHtmlPackageId: null,
      selectedSkdStartMode: 'FULL',
      exam: {
        active: false,
        packageId: null,
        packageTitle: '',
        examType: 'SKD',
        mode: 'FULL',
        questions: [],
        currentIndex: 0,
        answers: {},
        flags: {},
        secondsRemaining: 6000,
        startTime: null,
        timerInterval: null
      }
    };
