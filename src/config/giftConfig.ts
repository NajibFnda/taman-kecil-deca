/**
 * giftConfig.ts
 * Semua teks, surat, dialog, foto, video, dan lagu ada di file ini.
 * Ubah isinya, simpan, dan halaman akan memuat ulang sendiri saat `npm run dev`.
 *
 * Foto: taruh file di folder `public/photos/` lalu isi `src: '/photos/nama-file.jpg'`.
 * Video: taruh file MP4 di folder `public/videos/` lalu isi `src: '/videos/nama-file.mp4'`, `type: 'video'`, dan opsional `poster`.
 * Musik: taruh file di `public/music/` lalu isi `src: '/music/nama-file.mp3'`.
 * Kalau `src` dikosongkan, aplikasi memakai gambar/musik contoh buatan kode.
 */

export type SynthTrack = 'birthday' | 'garden' | 'lullaby';

export interface Photo {
  /** Kosongkan untuk memakai ilustrasi contoh. Mendukung gambar (.jpg/.png/.webp) dan video (.mp4/.webm/.mov). */
  src?: string;
  /** Opsional: 'image' atau 'video' (otomatis terdeteksi dari ekstensi file jika dikosongkan). */
  type?: 'image' | 'video';
  /** Opsional: gambar pratinjau (poster) untuk video di daftar thumbnail. */
  poster?: string;
  title?: string;
  caption?: string;
}

export interface PrivateGiftOverrides {
  whatsappNumber?: string;
  birthdayLetter?: {
    title?: string;
    opening?: string;
    paragraphs?: string[];
    closing?: string;
    signature?: string;
  };
  photos?: Photo[];
  songs?: Song[];
}

export interface LyricLine {
  /** Waktu mulai baris lirik dalam detik (mis. 7.23 untuk 00:07.23). */
  time: number;
  /** Teks lirik. Kosongkan ('') untuk menandai jeda instrumental. */
  text: string;
}

export interface Song {
  title: string;
  artist: string;
  /** URL file audio. Kalau kosong atau gagal dimuat, dipakai lagu synth 8-bit. */
  src?: string;
  synth: SynthTrack;
  /** Opsional: daftar lirik tersinkronisasi per detik lagu. */
  lyrics?: LyricLine[];
}

export interface RiverCatch {
  id: string;
  name: string;
  kind: 'fish' | 'lotus' | 'star' | 'duck';
  color: string;
  accent: string;
  note: string;
}

export interface CharacterPalette {
  skin: string;
  hair: string;
  hairShade: string;
  shirt: string;
  shirtShade: string;
  pants: string;
  pantsShade?: string;
  shoes: string;
  shoesShade?: string;
  /** 'hijab' untuk perempuan berhijab, 'long' rambut panjang, 'short' rambut pendek, 'bun' sanggul. */
  hairStyle: 'hijab' | 'long' | 'short' | 'bun';
  /** Gaya potongan baju & celana (opsional). */
  oversizedTop?: boolean;
  wideLegPants?: boolean;
  /** Warna tas selempang kecil di pinggang (opsional). */
  bagColor?: string;
  accessory?: 'bow' | 'cap' | 'none';
  accessoryColor?: string;
}

const RECIPIENT = 'Deca';
const SENDER = 'Nanda';

const PUBLIC_LETTER = {
  title: 'Akhirnya Kamu Sampai',
  opening: `${RECIPIENT},`,
  paragraphs: [
    'Selamat ulang tahun. Aku tahu kado ini sederhana: sebuah taman kecil yang bisa kamu jelajahi lewat layar.',
    'Semoga di usia barumu ini kamu selalu sehat, tenang, dan semakin banyak momen hangat yang datang ke harimu.',
    'Semoga mimpi-mimpimu yang kamu simpan pelan-pelan ketemu jalannya. Selamat merayakan harimu!',
  ],
  closing: 'Salam hangat,',
  signature: SENDER,
};

const PUBLIC_PHOTOS: Photo[] = [
  { title: 'Hari Pertama', caption: 'Momen pertama yang selalu bikin senyum kalau diingat.', src: '' },
  { title: 'Kopi Sore', caption: 'Cerita sore santai sambil menikmati suasana taman.', src: '' },
  { title: 'Langit Senja', caption: 'Menunggu matahari turun dengan tenang.', src: '' },
];

const PUBLIC_SONGS: Song[] = [
  { title: 'Selamat Ulang Tahun (8-bit)', artist: `${SENDER} & Synth`, synth: 'birthday', src: '' },
  { title: 'Sore di Taman', artist: 'Taman Kecil', synth: 'garden', src: '' },
  { title: 'Nina Bobo Lampu Taman', artist: 'Taman Kecil', synth: 'lullaby', src: '' },
];

export const giftConfig = {
  recipientName: RECIPIENT,
  senderName: SENDER,
  occasion: 'Selamat Ulang Tahun',
  siteTitle: `Taman Kecil untuk ${RECIPIENT}`,
  gardenName: 'Taman Kecil',

  intro: {
    title: 'Taman Kecil',
    greeting: `Hai ${RECIPIENT}. Aku bikin taman kecil ini cuma buat kamu. Jalan-jalan pelan aja, ada beberapa hal yang aku sembunyiin di sini.`,
    signature: `dari ${SENDER}`,
    startLabel: 'Mulai Petualangan',
    continueLabel: 'Lanjutkan Petualangan',
  },

  /** Surat pendek di kotak surat (Bab 1). */
  clueLetter: {
    title: 'Sepucuk Petunjuk',
    paragraphs: [
      `Selamat ulang tahun, ${RECIPIENT}.`,
      'Aku nitip sesuatu di rumah ujung jalan. Ikutin jalan bunga, seberangi jembatan kecil, terus naik tangga besar.',
      'Jangan buru-buru. Tamannya juga pengen dikenalin.',
    ],
    signature: `${SENDER}`,
    buttonLabel: 'Simpan Petunjuk',
  },

  lockedDoor: {
    title: 'Terkunci.',
    text: 'Sepertinya kamu membutuhkan sebuah kunci.',
    buttonLabel: 'Lihat Petunjuk',
  },

  keyFound: {
    title: 'Kunci rumah ditemukan!',
    text: 'Terselip di antara apel dan jeruk, ada kunci kuningan kecil dengan pita merah.',
    buttonLabel: 'Simpan kunci dan kembali',
  },

  /** Judul & petunjuk tiap bab di Quest Tracker (pojok kiri atas). */
  quests: [
    { title: 'Baca Petunjuk Awal', hint: 'Cari kotak surat bertanda seru di dekat tempatmu berdiri.' },
    { title: 'Rumah di Ujung Jalan', hint: 'Ikuti jalan bunga, seberangi jembatan, lalu naik tangga ke pintu rumah.' },
    { title: 'Cari Kunci Rumah', hint: 'Kunci rumah jatuh atau dititipkan di gerai buah dekat jembatan.' },
    { title: 'Kembali ke Rumah', hint: 'Kuncinya sudah di saku. Buka pintu rumah di atas tangga.' },
    { title: `Temui ${SENDER}`, hint: `Ada yang menunggumu di ruang tamu. Sapa ${SENDER}.` },
    { title: 'Buat Harapan', hint: 'Pejamkan mata, buat harapan, lalu tiup lilinnya.' },
    { title: 'Jelajahi Bebas', hint: 'Coba laptop di meja, mesin arcade, dan sudut foto di taman.' },
  ],

  vendor: {
    name: 'Bu Sari',
    linesBeforeKey: [
      'Selamat datang di gerai buah! Apelnya baru dipetik tadi pagi.',
      'Kamu nyari sesuatu? Hmm, coba lihat keranjang buah itu deh. Tadi ada yang nitip barang kecil di situ.',
    ],
    linesDefault: [
      'Buahnya manis-manis hari ini, kayak senyum kamu.',
      `Oh iya, selamat ulang tahun ya, ${RECIPIENT}!`,
    ],
    linesEarly: [
      'Halo! Mau beli buah? Jalan-jalan dulu juga boleh kok.',
      'Kalau bingung, coba baca kotak surat di taman bawah.',
    ],
  },

  /** Dialog dengan pengirim di ruang tamu (Bab 5). */
  meetDialogue: [
    `Akhirnya kamu sampai juga, sayaangg.`,
    'Aku udah nunggu dari tadi loh, tehnya sampai hampir dingin.',
    'Sebelum yang lain, aku mau kamu baca ini dulu yaa.',
  ],
  meetDialogueAction: 'Baca surat darinya',

  afterDialogue: [
    'Rumahnya bebas kamu jelajahi sekarang.',
    'Coba buka laptop di meja itu. Ada surat, album, musik, sama ruang buat tulis harapan kamu.',
  ],

  /** Dialog bonus setelah cerita selesai DAN Deca sudah pernah membuka Photobooth. */
  photoboothInviteDialogue: [
    'Eh, kamu udah nemu Sudut Foto di taman ya?',
    'Kalau kamu mau, ayo kita foto berdua di sana! Aku ikut jalan di belakangmu ya.',
  ],
  photoboothInviteAction: `Ajak ${SENDER} ke Photobooth`,
  partnerFollowingInside: [
    'Yuk keluar ke taman! Aku ikut di belakangmu, kita langsung ke dek MAIN & FOTO ya.',
  ],
  partnerFollowingGarden: [
    'Seru banget jalan bareng keliling taman. Kalau udah siap, yuk langsung buka Sudut Foto buat foto berdua!',
  ],

  /** Surat panjang (Bab 5). Tambah atau hapus paragraf sesukamu (atau isi di privateConfig.ts). */
  birthdayLetter: {
    title: PUBLIC_LETTER.title,
    opening: PUBLIC_LETTER.opening,
    paragraphs: [...PUBLIC_LETTER.paragraphs],
    closing: PUBLIC_LETTER.closing,
    signature: PUBLIC_LETTER.signature,
    continueLabel: 'Lanjut ke kejutan berikutnya',
    closeLabel: 'Tutup surat',
  },

  candle: {
    title: 'Pejamkan mata. Buat sebuah harapan.',
    buttonLabel: 'Padamkan lilinnya',
    afterText: 'Harapanmu sudah terbang. Semoga sampai.',
    candles: 5,
  },

  celebration: {
    kicker: 'Petualangan Selesai • 7/7 Bab',
    title: `Selamat Ulang Tahun, ${RECIPIENT}`,
    text: 'Semua bab sudah kamu lewati. Rumah dan taman sekarang bebas kamu jelajahi kapan saja.',
    exploreLabel: 'Jelajahi Rumah',
    rereadLabel: 'Baca Surat Lagi',
    albumLabel: 'Lihat Album',
    restartLabel: 'Ulang dari Awal',
  },

  laptop: {
    greeting: `Halo, ${RECIPIENT}`,
    lockedText: 'Layar laptop menyala: "Nanti dulu ya, temui aku dulu."',
    /** Diisi otomatis dari server (/api/memories) setelah sandi terverifikasi. */
    whatsappNumber: '',
  },

  /** Album foto & video di laptop. Media pribadi otomatis dimuat setelah sandi terverifikasi. */
  photos: [...PUBLIC_PHOTOS] as Photo[],

  /** Daftar lagu di pemutar kaset. Lagu pertama juga jadi musik latar. */
  songs: [...PUBLIC_SONGS] as Song[],

  photobooth: {
    title: 'Tiga Jepret, Satu Kenangan',
    footer: `Taman Kecil • ${RECIPIENT}`,
    footerDuo: `Taman Kecil • ${RECIPIENT} & ${SENDER}`,
    footerTrio: `Taman Kecil • ${RECIPIENT}, Naca & ${SENDER}`,
  },

  arcade: {
    title: 'Arcade Taman',
  },

  /** Pesan singkat saat memeriksa benda-benda dekoratif & sudut taman. */
  flavor: {
    mailboxAgain: 'Petunjuknya masih tersimpan rapi.',
    basketEarly: 'Keranjang penuh apel, jeruk, dan pir. Wanginya segar.',
    basketAfter: 'Buahnya segar-segar. Kuncinya sudah aman di sakumu.',
    fireplace: 'Apinya meletup pelan. Hangat sekali di sini.',
    bookshelf: 'Ada buku resep, komik lama, dan album yang sampulnya bergambar kucing.',
    teaSet: 'Teh melati. Masih hangat, kok.',
    bed: 'Kasurnya empuk banget dengan selimut sage hangat. Rasanya pengen rebahan sebentar sambil dengerin musik.',
    bedPartner: `${SENDER}: "Kamarnya aku siapin yang paling nyaman buat kamu istirahat ya, sayaangg."`,
    bedChild: 'Naca: "Hihi kasurnya empuk! Nanti malam Naca boleh bobo di tengah sama Mama sama Papa ya!"',
    vanity: 'Cermin hangat berlampu peri. Yang lagi ulang tahun hari ini kelihatan makin bersinar!',
    vanityPartner: `${SENDER}: "Nggak perlu dandan lama-lama juga kamu udah paling cantik buat aku kok."`,
    wardrobe: 'Lemari kayu berisi baju-baju sage, putih gading, dan hijab favoritmu yang tertata rapi.',
    playcorner: 'Sudut main Naca! Di dinding tergantung gambar krayon keluarga kecil: Mama, Naca, Papa, dan Mochi.',
    playcornerChild: 'Naca: "Itu gambar buatan Naca buat kado ulang tahun Mama! Ada Mochi-nya juga kan!"',
    bedroomDoorOpen: 'Pintu kamar terbuka! Yuk masuk dan lihat kamar tidurnya.',
    bedroomDoorClose: 'Pintu kamar ditutup kembali dengan lembut.',
    bedroomDoorBlocked: 'Geser sedikit dari ambang pintu dulu ya biar pintunya bisa ditutup.',
    chicken: 'Petok! Ayamnya kelihatan senang kamu datang.',
    campfireDay: 'Api unggun piknik menyala hangat. Coba ubah suasana taman ke Senja atau Malam!',
    campfireNight: 'Suara gemeretak api unggun di bawah langit malam... rasanya tenang sekali.',
    windmill: 'Kincir anginnya berputar pelan ditiup angin sore. Pemandangan dari sini lega sekali.',
    signpost:
      'Utara: Pondok & Air Mancur • Barat: Dek Main, Foto & Dermaga Pancing • Timur: Pasar, Api Unggun & Kembang Api.',
  },

  /** Reaksi lucu bergantian saat Deca mengelus ayam taman. */
  chickenPetLines: [
    'Petok! Ayamnya langsung lompat senang pas dielus Deca.',
    'Kokok manja! Ayamnya muter-muter kecil minta dielus lagi.',
    'Ayam taman mengepak-ngepak gembira, kayaknya dia sayang banget sama kamu.',
    'Petok petok! Ada tanda hati muncul di atas kepala si ayam!',
  ],
  chickenPartnerLines: [
    `${SENDER}: "Lucu banget, ayamnya sampai loncat-loncat gitu pas kamu elus!"`,
    `${SENDER}: "Kayaknya semua ayam di taman ini paling nurut sama kamu deh."`,
    `${SENDER}: "Hahaha gemes banget, si ayam langsung betah di dekat kamu."`,
  ],

  /** Kucing virtual yang jalan-jalan santai di ruang tamu. Ganti nama & dialognya sesukamu. */
  cat: {
    name: 'Mochi',
    petLines: [
      [
        'Meooong~! *menggesekkan kepala manja ke kaki Deca*',
        '(Terjemahan bahasa kucing: "Selamat ulang tahun, manusia favoritku! Kuenya boleh aku jilat dikit aja?")',
      ],
      [
        'Prrr... prrr... *mendengkur keras sambil merem melek*',
        '(Terjemahan: "Elus lagi di bagian dagu. Iya, di situ. Kamu jago banget, aku kasih bintang lima.")',
      ],
      [
        'Meong! *guling-guling di karpet minta perhatian*',
        '(Terjemahan: "Aku jagain rumah ini seharian lho. Gajiku tiga elusan dan satu pelukan, dibayar sekarang.")',
      ],
      [
        'Mew? *menatap Deca dengan mata bulat berbinar*',
        `(Terjemahan: "Kata ${SENDER}, kamu orang paling baik sedunia. Aku setuju, soalnya kamu wangi.")`,
      ],
      [
        'Meong meong! *menepuk-nepuk pelan tangan Deca*',
        `(Terjemahan: "Tadi ${SENDER} latihan ngomong selamat ulang tahun di depanku sepuluh kali. Jangan bilang-bilang ya.")`,
      ],
      [
        'Hoaaam... *menguap lebar lalu mengeong kecil*',
        '(Terjemahan: "Aku baru bangun tidur siang jam ketujuh. Hidup kucing memang berat, tapi buat kamu aku melek.")',
      ],
    ] as string[][],
    partnerLines: [
      `${SENDER}: "Mochi tuh cuma manja kalau sama kamu. Sama aku mah cuek banget."`,
      `${SENDER}: "Lihat tuh, ekornya sampai melingkar. Itu tandanya dia sayang sama kamu."`,
      `${SENDER}: "Kayaknya Mochi mau ikut ngerayain ulang tahun kamu juga deh."`,
    ],
  },

  /** Dua kucing luar rumah: Asep (hitam tuksedo) & Ucup (kucing mujaer) yang otomatis berteduh saat hujan! */
  outdoorCats: {
    asep: {
      name: 'Asep',
      petLines: [
        [
          'Meooong~ *Asep duduk tegak sok ganteng sambil mengedip pelan*',
          '(Terjemahan Asep: "Halo bos ulang tahun! Asep ini satpam resmi halaman depan rumah, gajinya whiskas dua bungkus ya.")',
        ],
        [
          'Prrr... *Asep nempel-nempelin pipi tuksedo item-putihnya ke kaki Deca*',
          '(Terjemahan Asep: "Tuxedo Asep udah rapi banget nih buat hadir di pesta ulang tahunmu!")',
        ],
        [
          'Mew! *Asep berguling pelan di depan teras sambil pamer cakar putihnya*',
          '(Terjemahan Asep: "Kalau Mochi jaga dalam rumah, Asep jaga halaman depan biar nggak ada yang ganggu.")',
        ],
      ] as string[][],
      shelterLines: [
        [
          'Meong brrr! *Asep meringkuk hangat di bawah atap teras depan rumah*',
          '(Terjemahan Asep: "Hujan rintik gini enaknya neduh di teras dulu ya! Bulu item-putih Asep pantang basah.")',
        ],
        [
          'Prrr... *Asep menatap tetesan hujan dari beranda kering sambil menguap*',
          '(Terjemahan Asep: "Untung teras rumahnya teduh! Tunggu hujannya reda dulu ya baru Asep patroli lagi.")',
        ],
      ] as string[][],
      partnerLines: [
        `${SENDER}: "Haha Asep tuh gayanya kayak pakai jas tuksedo terus ya, rapi banget!"`,
        `${SENDER}: "Pintar banget si Asep, begitu hujan langsung lari neduh ke teras rumah."`,
      ],
    },
    ucup: {
      name: 'Ucup',
      petLines: [
        [
          'Meooong! *Ucup si kucing mujaer menggesek-gesek manja minta dielus kepalanya*',
          '(Terjemahan Ucup: "Selamat ulang tahun Kak Deca! Ucup tadi habis mampir ke lapak Bu Sari tapi nggak dikasih ikan, sedih deh.")',
        ],
        [
          'Prrr prrr~ *Ucup mengangkat ekor lorengnya tinggi-tinggi dengan bangga*',
          '(Terjemahan Ucup: "Motif loreng mujaer Ucup keren kan? Kata orang-orang kucing mujaer itu paling setia lho!")',
        ],
        [
          'Mew mew! *Ucup ikut jalan kecil di dekat dek Arcade sambil melirik Deca*',
          '(Terjemahan Ucup: "Abis main Tetris atau Photobooth, jangan lupa elus Ucup lagi ya!")',
        ],
      ] as string[][],
      shelterLines: [
        [
          'Meong~! *Ucup berteduh manis di bawah kanopi hijau-putih mesin Arcade*',
          '(Terjemahan Ucup: "Hujan turun, Ucup langsung ngebut neduh di bawah kanopi Arcade! Hangat dan kering di sini.")',
        ],
        [
          'Prrr... *Ucup melingkarkan badannya di dek kayu yang teduh dari hujan*',
          '(Terjemahan Ucup: "Suara hujan di atap kanopi bikin Ucup ngantuk... boleh elus punggung Ucup bentar?")',
        ],
      ] as string[][],
      partnerLines: [
        `${SENDER}: "Gemes banget si Ucup, kucing mujaer paling santai sejagat taman!"`,
        `${SENDER}: "Lihat deh, si Ucup langsung tahu tempat teduh paling pewe di bawah kanopi Arcade."`,
      ],
    },
  },

  /** Karakter anak kecil perempuan (Naca, 6 tahun, berhijab) di ruang tamu. */
  child: {
    name: 'Naca',
    age: 6,
    linesBeforeComplete: [
      `Hai Mama ${RECIPIENT}! Selamat ulang tahun yaaa!`,
      `Papa ${SENDER} udah nunggu dari tadi tuh. Naca bantuin jaga kuenya biar nggak dijilat Mochi hihi.`,
    ],
    linesNeedPartner: [
      'Naca juga pengen main ke taman lihat ayam sama bunga-bunga!',
      `Tapi ajak Papa ${SENDER} jalan bareng dulu yuk (coba buka Sudut Foto di taman lalu ngobrol ke Papa), biar kita jalan-jalan bertiga!`,
    ],
    inviteLines: [
      `Yeeey! Mama ${RECIPIENT} sama Papa ${SENDER} mau jalan-jalan ke taman ya?`,
      'Naca boleh ikut jugaaa? Naca janji nggak lari-larian jauh kok!',
    ],
    inviteAction: 'Ajak Naca jalan-jalan bareng',
    followingInside: [
      'Horeee! Ayo keluar ke taman sekarang, Mama! Naca ikut jalan di belakang Papa ya!',
    ],
    followingGarden: [
      'Wah tamannya luas banget! Naca senang banget bisa jalan-jalan bertiga sama Mama sama Papa!',
    ],
    fireworksLine: `Naca: "Waaah kembang apinya terang bangettt! Selamat ulang tahun Mama ${RECIPIENT}!"`,
  },

  /** Reaksi saat menyalakan kembang api ulang tahun di langit taman. */
  fireworks: {
    switchedToNight: 'Langit diredupkan ke Malam biar kembang api ulang tahunnya makin berkilau!',
    launched: 'Duar! Kembang api ulang tahun menerangi langit taman untuk Deca!',
    launchedWithPartner: `${SENDER}: "Selamat ulang tahun lagi ya, sayaangg. Cantik banget kembang apinya!"`,
  },

  /** Interaksi taman bunga pink cerah di sekeliling kolam air mancur. */
  flowerGarden: {
    soloLines: [
      'Wangi lembut bunga pink menyapa, kelopak sakura kecil beterbangan ditiup angin taman!',
      'Taman bunga pink di sekeliling air mancur ini mekar paling cerah hari ini, spesial untuk ulang tahunmu.',
      'Kupu-kupu kecil ikut menari di atas bunga mawar pink dan sakura pastel. Rasanya adem banget.',
      'Kelopak bunga pinknya berkilau lembut terkena sinar matahari, manis seperti senyummu hari ini!',
    ],
    partnerLines: [
      `Aku sengaja tanam taman bunga pink cerah mengelilingi air mancur ini buat kamu, ${RECIPIENT}.`,
      'Setiap kelopaknya mekar pas hari ulang tahunmu. Boleh foto-foto atau santai di sini selama kamu mau ya, sayaangg.',
    ],
    trioLines: [
      `Waaah bunganya pink semuaaa! Cantik banget, Mama ${RECIPIENT}!`,
      `Kata Papa ${SENDER}, taman bunga pink ini ditanam khusus buat ulang tahun Mama. Naca mau petik satu buat diselipin di hijab Mama hihi!`,
    ],
  },

  /** Ayunan kayu berbunga di depan rumah. */
  swing: {
    soloLines: [
      'Wuuush~ Angin sejuk depan rumah terasa nyaman banget di atas ayunan! (Tekan gerak atau E untuk turun)',
      'Ayunan depan rumah berayun pelan sambil lihat taman bunga pink di sebelah. Tenang sekali!',
      'Rasanya pengen duduk lama-lama di ayunan ini sambil dengerin lagu favoritmu.',
    ],
    partnerToast: `${SENDER}: "Pegangan yang erat ya, sayaangg! Aku temenin main ayunan di depan rumah." (Tekan gerak atau E untuk turun)`,
    trioToast: `Naca: "Wiiiih seru banget naik ayunan bertiga di depan rumah! Lebih tinggi lagi, Papa!" (Tekan gerak atau E untuk turun)`,
    dismountToast: 'Turun dari ayunan dengan santai.',
  },

  /** Lentera langit harapan (Sky Lanterns) & Spot Piknik sisi barat rumah. */
  lanterns: {
    switchedToNight: 'Langit diredupkan ke Malam supaya lentera emasnya berkilau indah di langit!',
    soloToast: 'Puluhan lentera emas perlahan terbang membawa harapan ulang tahunmu ke langit malam.',
    partnerToast: `${SENDER}: "Cantik banget langitnya penuh lentera... semoga semua harapanmu tahun ini terkabul ya, sayaangg."`,
    trioToast: `Naca: "Waaah lenteranya terbang tinggi kayak bintang! Selamat ulang tahun Mama ${RECIPIENT}!"`,
  },
  picnic: {
    soloLines: [
      'Duduk santai di tikar piknik dekat kincir angin sambil menyeruput teh hangat dan buah segar. (Tekan gerak atau E untuk bangun)',
      'Angin sore dari kincir angin bikin piknik di samping rumah ini terasa damai banget.',
    ],
    partnerToast: `${SENDER}: "Sini duduk santai dulu, sayaangg. Aku udah siapin teh hangat sama kue buah buat piknik kita." (Tekan gerak atau E untuk bangun)`,
    trioToast: `Naca: "Yeeey piknik bertiga dekat kincir angin! Naca mau kue stroberinya ya Mama!" (Tekan gerak atau E untuk bangun)`,
  },
  sofa: {
    soloLines: [
      'Duduk santai di sofa empuk dekat perapian hangat sambil ditemani Mochi. (Tekan gerak atau E untuk bangun)',
      'Sofanya nyaman banget buat rebahan santai sambil dengerin musik ruang tamu.',
    ],
    partnerToast: `${SENDER}: "Duduk sebelahan di sofa gini sambil dengerin api perapian rasanya hangat banget ya, sayaangg." (Tekan gerak atau E untuk bangun)`,
    trioToast: `Naca: "Asyiiik duduk bareng di sofa bertiga! Naca di tengah ya Mama sama Papa!" (Tekan gerak atau E untuk bangun)`,
  },
  campingTent: {
    soloLines: [
      'Tenda camping kanvas di samping api unggun ini sudah lengkap dengan matras empuk, bantal, dan lentera hangat.',
      'Suara gemeretak api unggun dari depan tenda bikin sudut selatan taman ini terasa kayak kemah kecil pribadi.',
      'Di dalam tenda ada dua bantal empuk dan bendera warna-warni, pas banget buat istirahat malam sambil lihat bintang.',
    ],
    partnerLines: [
      `Aku pasang tenda camping ini tepat menghadap api unggun biar kita bisa kemah santai kapan aja, ${RECIPIENT}.`,
      'Nanti malam kita bakar marshmallow, dengerin musik, terus cerita panjang sampai ketiduran di sini ya, sayaangg.',
    ],
    trioLines: [
      `Waaah ada tenda camping beneran di sebelah api unggun! Ada lenteranya juga di dalam, Mama ${RECIPIENT}!`,
      `Naca mau kemah bareng Mama sama Papa ${SENDER} malam ini! Boleh bawa Mochi masuk tenda ngga?`,
    ],
  },
  weather: {
    clear: 'Cuaca taman: Cerah Tenang',
    sakura: 'Cuaca taman: Angin Kelopak Sakura Pink!',
    rain: 'Cuaca taman: Hujan Rintik Hangat (payung terbuka otomatis!)',
  },
  cakeStudio: {
    savedToast: 'Kue ulang tahun kreasimu sudah ditaruh di meja dapur & ruang tamu!',
  },
  polaroidWall: {
    savedToast: 'Foto Photobooth barumu otomatis digantung di tali lampu peri Kamar Tidur!',
  },

  /** Mini-game Mancing Santai di Sungai. */
  fishing: {
    title: 'Mancing Santai di Sungai',
    catches: [
      {
        id: 'koi',
        name: 'Ikan Koi Oranye',
        kind: 'fish',
        color: '#e87a3d',
        accent: '#fff5e4',
        note: 'Ikan koi pembawa keberuntungan! Warnanya cerah banget di air.',
      },
      {
        id: 'goldfish',
        name: 'Ikan Mas Mini',
        kind: 'fish',
        color: '#f2be42',
        accent: '#fff6cc',
        note: 'Si kecil yang lincah! Setelah disapa sebentar, kita lepas lagi ke sungai ya.',
      },
      {
        id: 'lotus',
        name: 'Bunga Teratai Pink',
        kind: 'lotus',
        color: '#eb8ca0',
        accent: '#5c914b',
        note: 'Kelopaknya mekar lembut dengan embun air sungai yang wangi.',
      },
      {
        id: 'star',
        name: 'Bintang Sungai Emas',
        kind: 'star',
        color: '#f4c84b',
        accent: '#fff9d6',
        note: 'Hiasan bintang kecil yang berkilau kena pantulan cahaya langit!',
      },
      {
        id: 'duck',
        name: 'Bebek Karet Kuning',
        kind: 'duck',
        color: '#f7d547',
        accent: '#e6782e',
        note: 'Lho, kok ada bebek karet nyasar di sungai taman? Lucu banget!',
      },
    ] as RiverCatch[],
  },

  /** Kalimat afirmasi acak saat melempar koin di Air Mancur Harapan. */
  wishingFountain: [
    'Plung! Koin harapan jatuh berkilau: semoga tahun ini hatimu selalu tenang dan ringan.',
    'Plung! Air mancur beriak: kamu sudah berjuang hebat sejauh ini, bangga banget sama kamu.',
    'Plung! Semoga hal-hal baik datang ke kamu tanpa harus kamu kejar terlalu lelah.',
    'Plung! Koinmu tenggelam pelan: semoga tawa kecilmu hari ini awet sepanjang tahun.',
    'Plung! Semoga semua doa diam-diam yang kamu simpan pelan-pelan ketemu jalannya.',
    'Plung! Koin harapan berbinar: jangan lupa bahagia dan istirahat yang cukup ya.',
  ],

  /** Reaksi khusus Nanda jika ikut berdiri di samping Deca di Air Mancur / Api Unggun. */
  fountainPartnerLines: [
    'Plung! Wah, kamu baru lempar koin harapan ya?',
    'Nggak usah dikasih tahu isinya biar manjur. Yang penting, aku ikut aminin dari sebelahmu.',
  ],
  campfirePartnerLines: [
    'Hangat banget ya duduk dekat api unggun gini bareng kamu.',
    'Kalau suasana tamannya diganti ke Senja atau Malam di pojok kanan atas, cahayanya makin cantik lho.',
  ],

  /**
   * Warna karakter piksel. Ubah warna rambut, baju, dan lainnya.
   * Kalau punya sprite sheet sendiri (PNG 4 kolom x 4 baris, tiap sel 16x24 piksel,
   * baris: bawah, atas, kiri, kanan; kolom: diam, jalan1, diam, jalan2),
   * isi `playerSpriteSheet` dengan URL-nya, misalnya '/sprites/deca.png'.
   */
  characters: {
    /** Outfit utama penerima (default untuk eksplorasi, dialog, cutscene, & Photobooth). */
    player: {
      skin: '#f4ccb0',
      hair: '#EFE5DC',
      hairShade: '#D4C5B7',
      shirt: '#A8B8A5',
      shirtShade: '#8D9E8A',
      pants: '#F2EFE9',
      pantsShade: '#DAD4C8',
      shoes: '#F4C2C2',
      shoesShade: '#D69D9F',
      hairStyle: 'hijab',
      oversizedTop: true,
      wideLegPants: true,
      bagColor: '#1F1F1F',
      accessory: 'none',
    } as CharacterPalette,
    /** Outfit alternatif penerima untuk ganti baju di mode Avatar Photobooth. */
    playerAlt: {
      skin: '#f4ccb0',
      hair: '#F7F5F0',
      hairShade: '#DCD6CB',
      shirt: '#FAF9F6',
      shirtShade: '#E0DBD1',
      pants: '#F2EFE9',
      pantsShade: '#D7D1C5',
      shoes: '#F4C2C2',
      shoesShade: '#D69D9F',
      hairStyle: 'hijab',
      oversizedTop: false,
      wideLegPants: true,
      bagColor: '#1F1F1F',
      accessory: 'none',
    } as CharacterPalette,
    partner: {
      skin: '#e3b08c',
      hair: '#1f1a17',
      hairShade: '#0f0c0a',
      shirt: '#7a9e6b',
      shirtShade: '#5c7e50',
      pants: '#4a3b30',
      shoes: '#2b2118',
      hairStyle: 'short',
      accessory: 'none',
    } as CharacterPalette,
    vendor: {
      skin: '#d9a07a',
      hair: '#8a8a8a',
      hairShade: '#6a6a6a',
      shirt: '#e8b04a',
      shirtShade: '#c38f2f',
      pants: '#8c4a3a',
      shoes: '#3a2a22',
      hairStyle: 'bun',
      accessory: 'none',
    } as CharacterPalette,
    playerSpriteSheet: '/sprites/deca-sheet.png',
    partnerSpriteSheet: '/sprites/nanda-sheet.png',
    childSpriteSheet: '/sprites/naca-sheet.png',
    vendorSpriteSheet: '/sprites/vendor-sheet.png',
    chickenSpriteSheet: '/sprites/chicken-sheet.png',
    catSpriteSheet: '/sprites/cat-sheet.png',
    asepSpriteSheet: '/sprites/asep-sheet.png',
    ucupSpriteSheet: '/sprites/ucup-sheet.png',
    portraits: {
      player: '/sprites/portraits/deca.png',
      partner: '/sprites/portraits/nanda.png',
      child: '/sprites/portraits/naca.png',
      vendor: '/sprites/portraits/vendor.png',
      cat: '/sprites/portraits/cat.png',
      asep: '/sprites/portraits/asep.png',
      ucup: '/sprites/portraits/ucup.png',
    },
  },

  /** 1 = piksel halus, 2 = piksel besar & retro. */
  pixelScale: 2,
};

export function resetGiftConfigToPublic(): void {
  giftConfig.birthdayLetter.title = PUBLIC_LETTER.title;
  giftConfig.birthdayLetter.opening = PUBLIC_LETTER.opening;
  giftConfig.birthdayLetter.paragraphs = [...PUBLIC_LETTER.paragraphs];
  giftConfig.birthdayLetter.closing = PUBLIC_LETTER.closing;
  giftConfig.birthdayLetter.signature = PUBLIC_LETTER.signature;
  giftConfig.laptop.whatsappNumber = '';
  giftConfig.photos = [...PUBLIC_PHOTOS];
  giftConfig.songs = [...PUBLIC_SONGS];
}

export function applyPrivateGiftOverrides(priv?: PrivateGiftOverrides | null): void {
  resetGiftConfigToPublic();
  if (!priv) return;
  if (priv.birthdayLetter) {
    if (priv.birthdayLetter.title) giftConfig.birthdayLetter.title = priv.birthdayLetter.title;
    if (priv.birthdayLetter.opening) giftConfig.birthdayLetter.opening = priv.birthdayLetter.opening;
    if (Array.isArray(priv.birthdayLetter.paragraphs) && priv.birthdayLetter.paragraphs.length > 0) {
      giftConfig.birthdayLetter.paragraphs = [...priv.birthdayLetter.paragraphs];
    }
    if (priv.birthdayLetter.closing) giftConfig.birthdayLetter.closing = priv.birthdayLetter.closing;
    if (priv.birthdayLetter.signature) giftConfig.birthdayLetter.signature = priv.birthdayLetter.signature;
  }
  if (typeof priv.whatsappNumber === 'string') {
    giftConfig.laptop.whatsappNumber = priv.whatsappNumber;
  }
  if (Array.isArray(priv.photos) && priv.photos.length > 0) {
    giftConfig.photos = [...priv.photos];
  }
  if (Array.isArray(priv.songs) && priv.songs.length > 0) {
    giftConfig.songs = [...priv.songs, ...PUBLIC_SONGS];
  }
}

export type GiftConfig = typeof giftConfig;
