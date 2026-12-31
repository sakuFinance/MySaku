var KUNCI_PENYIMPANAN = "celengangweh_transaksi_v1";
var KUNCI_AKUN = "celengangweh_akun_v1";
var KUNCI_SESI = "celengangweh_sesi_v1";
var KUNCI_ANGGARAN = "celengangweh_anggaran_v1";

var daftarJenis = [];
var daftarKategori = [];
var daftarKeterangan = [];
var daftarNominal = [];
var daftarTanggal = [];
var indeksSedangDiedit = -1;

var targetTabungan = 0;
var batasKategoriPengeluaran = {
    Makanan: 0,
    Transportasi: 0,
    Kuliah: 0,
    "Uang Saku": 0,
    Lainnya: 0
};

function formatRupiah(angka) {
    return "Rp " + Number(angka).toLocaleString("id-ID");
}

function escapeHTML(teks) {
    return String(teks)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function ambilInisial(nama) {
    var bersih = String(nama || "").trim();
    if (!bersih) {
        return "?";
    }
    return bersih.charAt(0).toUpperCase();
}

function ambilDaftarAkun() {
    var tersimpan = localStorage.getItem(KUNCI_AKUN);
    if (!tersimpan) {
        return [];
    }
    try {
        var parsed = JSON.parse(tersimpan);
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        return [];
    }
}

function simpanDaftarAkun(daftarAkun) {
    localStorage.setItem(KUNCI_AKUN, JSON.stringify(daftarAkun));
}

function ambilSesiAktif() {
    var tersimpan = localStorage.getItem(KUNCI_SESI);
    if (!tersimpan) {
        return null;
    }
    try {
        return JSON.parse(tersimpan);
    } catch (err) {
        return null;
    }
}

function halamanSaatIniAutentikasi() {
    var path = window.location.pathname.toLowerCase();
    return (
        path.indexOf("register.html") !== -1 ||
        path.indexOf("index.html") !== -1 ||
        path.endsWith("/")
    );
}

function wajibLoginDulu() {
    if (halamanSaatIniAutentikasi()) {
        return true;
    }
    var sesi = ambilSesiAktif();
    if (!sesi || !sesi.username) {
        window.location.href = "index.html";
        return false;
    }
    return true;
}

function toggleMenuProfil(event) {
    if (event) {
        event.stopPropagation();
    }
    var popover = document.getElementById("popover-profil");
    if (!popover) {
        return;
    }
    if (popover.className.indexOf("buka") !== -1) {
        popover.className = "popover-profil";
    } else {
        popover.className = "popover-profil buka";
    }
}

function tutupMenuProfil() {
    var popover = document.getElementById("popover-profil");
    if (popover) {
        popover.className = "popover-profil";
    }
}

document.addEventListener("click", function (event) {
    var popover = document.getElementById("popover-profil");
    var tombol = document.getElementById("tombol-profil-bulet");
    if (!popover || popover.className.indexOf("buka") === -1) {
        return;
    }
    if (!popover.contains(event.target) && (!tombol || !tombol.contains(event.target))) {
        tutupMenuProfil();
    }
});

function gantiAkunCepat(usernameTarget) {
    var daftarAkun = ambilDaftarAkun();
    var idx;
    for (idx = 0; idx < daftarAkun.length; idx = idx + 1) {
        if (daftarAkun[idx].username === usernameTarget) {
            localStorage.setItem(KUNCI_SESI, JSON.stringify({
                nama: daftarAkun[idx].nama,
                username: daftarAkun[idx].username,
                ingat: true
            }));
            perbaruiStatusAkun();
            tutupMenuProfil();
            return;
        }
    }
}

function hapusAkun(usernameTarget) {
    var daftarAkun = ambilDaftarAkun();
    var sesi = ambilSesiAktif();
    var targetLower = String(usernameTarget || "").toLowerCase();
    var akunDitemukan = null;
    var daftarBaru = [];
    var idx;

    for (idx = 0; idx < daftarAkun.length; idx = idx + 1) {
        if (daftarAkun[idx].username.toLowerCase() === targetLower) {
            akunDitemukan = daftarAkun[idx];
        } else {
            daftarBaru.push(daftarAkun[idx]);
        }
    }

    if (!akunDitemukan) {
        return;
    }

    if (!confirm("Hapus akun " + akunDitemukan.nama + " (@" + akunDitemukan.username + ")?")) {
        return;
    }

    simpanDaftarAkun(daftarBaru);

    if (sesi && sesi.username && sesi.username.toLowerCase() === targetLower) {
        localStorage.removeItem(KUNCI_SESI);
        tutupMenuProfil();
        alert("Akun aktif berhasil dihapus.");
        window.location.href = "index.html";
        return;
    }

    perbaruiStatusAkun();
    alert("Akun @" + akunDitemukan.username + " berhasil dihapus.");
}

function hapusAkunAktif() {
    var sesi = ambilSesiAktif();
    if (!sesi || !sesi.username) {
        alert("Tidak ada akun aktif yang sedang masuk.");
        return;
    }
    hapusAkun(sesi.username);
}

function muatAnggaran() {
    var tersimpan = localStorage.getItem(KUNCI_ANGGARAN);
    targetTabungan = 0;
    batasKategoriPengeluaran = {
        Makanan: 0,
        Transportasi: 0,
        Kuliah: 0,
        "Uang Saku": 0,
        Lainnya: 0
    };

    if (!tersimpan) {
        return;
    }

    try {
        var parsed = JSON.parse(tersimpan);
        if (parsed && typeof parsed === "object") {
            if (!isNaN(parseInt(parsed.targetTabungan, 10)) && parseInt(parsed.targetTabungan, 10) >= 0) {
                targetTabungan = parseInt(parsed.targetTabungan, 10);
            }
            if (parsed.kategori && typeof parsed.kategori === "object") {
                var kunciKat;
                for (kunciKat in batasKategoriPengeluaran) {
                    if (Object.prototype.hasOwnProperty.call(batasKategoriPengeluaran, kunciKat)) {
                        var nilaiKat = parseInt(parsed.kategori[kunciKat], 10);
                        if (!isNaN(nilaiKat) && nilaiKat >= 0) {
                            batasKategoriPengeluaran[kunciKat] = nilaiKat;
                        }
                    }
                }
            }
        }
    } catch (err) {
        targetTabungan = 0;
    }
}

function simpanAnggaran() {
    localStorage.setItem(KUNCI_ANGGARAN, JSON.stringify({
        targetTabungan: targetTabungan,
        kategori: batasKategoriPengeluaran
    }));
}

function isiFormAnggaran() {
    var elTarget = document.getElementById("input-target-tabungan");
    var elPilihKat = document.getElementById("anggaran-kategori");
    var elBatasKat = document.getElementById("batas-kategori");

    if (elTarget) {
        elTarget.value = targetTabungan > 0 ? targetTabungan : "";
    }
    if (elPilihKat && elBatasKat) {
        var batasSaatIni = batasKategoriPengeluaran[elPilihKat.value] || 0;
        elBatasKat.value = batasSaatIni > 0 ? batasSaatIni : "";
    }
}

function simpanBatasKategori() {
    var elPilihKat = document.getElementById("anggaran-kategori");
    var elBatasKat = document.getElementById("batas-kategori");
    if (!elPilihKat || !elBatasKat) {
        return;
    }

    var kategoriDipilih = elPilihKat.value;
    var teksBatas = elBatasKat.value.trim();
    var nilaiBatas = teksBatas === "" ? 0 : parseInt(teksBatas, 10);

    if (isNaN(nilaiBatas) || nilaiBatas < 0) {
        alert("Masukkan batas anggaran yang valid (0 atau lebih).");
        elBatasKat.focus();
        return;
    }

    batasKategoriPengeluaran[kategoriDipilih] = nilaiBatas;
    simpanAnggaran();
    isiFormAnggaran();
    perbaruiTampilan();
    alert(
        nilaiBatas > 0
            ? "Batas anggaran kategori " + kategoriDipilih + " disimpan."
            : "Batas anggaran kategori " + kategoriDipilih + " dihapus."
    );
}

function hapusBatasKategori() {
    var elPilihKat = document.getElementById("anggaran-kategori");
    if (!elPilihKat) {
        return;
    }

    var kategoriDipilih = elPilihKat.value;
    var batasSaatIni = batasKategoriPengeluaran[kategoriDipilih] || 0;

    if (batasSaatIni === 0) {
        alert("Batas anggaran kategori " + kategoriDipilih + " memang belum diatur.");
        return;
    }

    if (confirm("Hapus batas anggaran kategori " + kategoriDipilih + "?")) {
        batasKategoriPengeluaran[kategoriDipilih] = 0;
        simpanAnggaran();
        isiFormAnggaran();
        perbaruiTampilan();
        alert("Batas anggaran kategori " + kategoriDipilih + " berhasil dihapus.");
    }
}

function simpanTargetTabungan() {
    var elTarget = document.getElementById("input-target-tabungan");
    if (!elTarget) {
        return;
    }

    var teksNilai = elTarget.value.trim();
    var nilaiTarget = teksNilai === "" ? 0 : parseInt(teksNilai, 10);

    if (isNaN(nilaiTarget) || nilaiTarget < 0) {
        alert("Masukkan target tabungan yang valid (0 atau lebih).");
        elTarget.focus();
        return;
    }

    targetTabungan = nilaiTarget;
    simpanAnggaran();
    isiFormAnggaran();
    perbaruiTampilan();
    alert(nilaiTarget > 0 ? "Target tabungan disimpan." : "Target tabungan dihapus.");
}

function hapusTargetTabungan() {
    if (targetTabungan === 0) {
        alert("Target tabungan memang belum diatur.");
        return;
    }

    if (confirm("Hapus target tabungan saat ini?")) {
        targetTabungan = 0;
        simpanAnggaran();
        isiFormAnggaran();
        perbaruiTampilan();
        alert("Target tabungan berhasil dihapus.");
    }
}

function gambarProgresAnggaranDanTarget(saldoBersih, totalKeluarKategori) {
    var wadah = document.getElementById("wadah-progres-target");
    if (!wadah) {
        return;
    }

    var daftarNamaKategori = ["Makanan", "Transportasi", "Kuliah", "Uang Saku", "Lainnya"];
    var htmlProgres = "";
    var adaItem = false;

    if (targetTabungan > 0) {
        adaItem = true;
        var saldoPositif = saldoBersih > 0 ? saldoBersih : 0;
        var persenTarget = Math.round((saldoPositif / targetTabungan) * 100);
        var lebarTarget = persenTarget > 100 ? 100 : persenTarget;
        var kelasTarget = persenTarget >= 100 ? "batang-masuk" : "batang-peringatan";

        htmlProgres = htmlProgres +
            "<div class='baris-grafik'>" +
            "<div class='label-grafik'>Target Tabungan — Terkumpul: " + formatRupiah(saldoPositif) +
            " / Target: " + formatRupiah(targetTabungan) + " (" + persenTarget + "%)</div>" +
            "<div class='jalur-batang'>" +
            "<div class='" + kelasTarget + "' style='width: " + lebarTarget + "%;'></div>" +
            "</div>" +
            "</div>";
    }

    var idx;
    for (idx = 0; idx < daftarNamaKategori.length; idx = idx + 1) {
        var namaKat = daftarNamaKategori[idx];
        var batasKat = batasKategoriPengeluaran[namaKat] || 0;
        if (batasKat > 0) {
            adaItem = true;
            var terpakaiKat = totalKeluarKategori[idx] || 0;
            var persenKat = Math.round((terpakaiKat / batasKat) * 100);
            var lebarKat = persenKat > 100 ? 100 : persenKat;
            var kelasKat = persenKat > 100 ? "batang-keluar" : (persenKat >= 80 ? "batang-peringatan" : "batang-masuk");

            htmlProgres = htmlProgres +
                "<div class='baris-grafik'>" +
                "<div class='label-grafik'>Anggaran " + escapeHTML(namaKat) + " — Terpakai: " + formatRupiah(terpakaiKat) +
                " / Batas: " + formatRupiah(batasKat) + " (" + persenKat + "%)</div>" +
                "<div class='jalur-batang'>" +
                "<div class='" + kelasKat + "' style='width: " + lebarKat + "%;'></div>" +
                "</div>" +
                "</div>";
        }
    }

    if (!adaItem) {
        wadah.innerHTML = "<p class='tengah'>Belum ada target tabungan atau batas anggaran yang diatur.</p>";
        return;
    }

    wadah.innerHTML = htmlProgres;
}

function perbaruiHalamanProfil() {
    var elDetail = document.getElementById("detail-profil-halaman");
    var elDaftar = document.getElementById("daftar-akun-halaman");
    if (!elDetail && !elDaftar) {
        return;
    }

    var sesi = ambilSesiAktif();
    var daftarAkun = ambilDaftarAkun();

    if (elDetail) {
        if (sesi && sesi.username) {
            elDetail.innerHTML =
                "<p><strong>Nama:</strong> " + escapeHTML(sesi.nama) + "</p>" +
                "<p><strong>Username:</strong> @" + escapeHTML(sesi.username) + "</p>" +
                "<p><strong>Jumlah Transaksi:</strong> " + daftarNominal.length + " data</p>";
        } else {
            elDetail.innerHTML = "<p>Mode tamu (belum masuk akun).</p>";
        }
    }

    if (elDaftar) {
        if (daftarAkun.length === 0) {
            elDaftar.innerHTML = "<p class='teks-bantu'>Belum ada akun tersimpan.</p>";
        } else {
            var htmlAkun = "";
            var idxAkun;
            for (idxAkun = 0; idxAkun < daftarAkun.length; idxAkun = idxAkun + 1) {
                var akunItem = daftarAkun[idxAkun];
                var sedangAktif = sesi && sesi.username && sesi.username.toLowerCase() === akunItem.username.toLowerCase();
                htmlAkun = htmlAkun +
                    "<div class='baris-akun-halaman'>" +
                    "<div><strong>" + escapeHTML(akunItem.nama) + "</strong> <span class='teks-bantu' style='display:inline;'>(@" + escapeHTML(akunItem.username) + ")</span></div>" +
                    "<div style='display:flex; gap:6px;'>" +
                    (sedangAktif
                        ? "<span class='badge-rasio'>Aktif</span>"
                        : "<button type='button' class='tombol-edit-kecil' onclick=\"gantiAkunCepat('" + escapeHTML(akunItem.username) + "'); perbaruiHalamanProfil();\">Ganti</button>") +
                    "<button type='button' class='tombol-hapus-kecil' onclick=\"hapusAkun('" + escapeHTML(akunItem.username) + "'); perbaruiHalamanProfil();\">Hapus</button>" +
                    "</div>" +
                    "</div>";
            }
            elDaftar.innerHTML = htmlAkun;
        }
    }
}

function eksporDataJSON() {
    var dataEkspor = {
        transaksi: {
            jenis: daftarJenis,
            kategori: daftarKategori,
            keterangan: daftarKeterangan,
            nominal: daftarNominal,
            tanggal: daftarTanggal
        },
        anggaran: {
            targetTabungan: targetTabungan,
            kategori: batasKategoriPengeluaran
        }
    };
    var teksJSON = JSON.stringify(dataEkspor, null, 2);
    var blob = new Blob([teksJSON], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = "mysaku-backup.json";
    document.body.appendChild(tautan);
    tautan.click();
    document.body.removeChild(tautan);
    URL.revokeObjectURL(url);
}

function imporDataJSON() {
    var elArea = document.getElementById("teks-impor-json");
    if (!elArea) {
        return;
    }
    var mentah = elArea.value.trim();
    if (!mentah) {
        alert("Tempelkan teks JSON backup terlebih dahulu.");
        return;
    }
    try {
        var parsed = JSON.parse(mentah);
        if (parsed.transaksi && typeof parsed.transaksi === "object") {
            daftarJenis = Array.isArray(parsed.transaksi.jenis) ? parsed.transaksi.jenis : [];
            daftarKategori = Array.isArray(parsed.transaksi.kategori) ? parsed.transaksi.kategori : [];
            daftarKeterangan = Array.isArray(parsed.transaksi.keterangan) ? parsed.transaksi.keterangan : [];
            daftarNominal = Array.isArray(parsed.transaksi.nominal) ? parsed.transaksi.nominal : [];
            daftarTanggal = Array.isArray(parsed.transaksi.tanggal) ? parsed.transaksi.tanggal : [];
            simpanData();
        }
        if (parsed.anggaran && typeof parsed.anggaran === "object") {
            targetTabungan = parseInt(parsed.anggaran.targetTabungan, 10) || 0;
            if (parsed.anggaran.kategori && typeof parsed.anggaran.kategori === "object") {
                var katKey;
                for (katKey in batasKategoriPengeluaran) {
                    if (Object.prototype.hasOwnProperty.call(batasKategoriPengeluaran, katKey)) {
                        batasKategoriPengeluaran[katKey] = parseInt(parsed.anggaran.kategori[katKey], 10) || 0;
                    }
                }
            }
            simpanAnggaran();
            isiFormAnggaran();
        }
        perbaruiTampilan();
        perbaruiHalamanProfil();
        alert("Data JSON berhasil diimpor.");
    } catch (err) {
        alert("Format JSON tidak valid.");
    }
}

function sinkronkanTombolEditForm() {
    var btnSimpan = document.getElementById("tombol-simpan-transaksi");
    var btnBatal = document.getElementById("tombol-batal-edit");

    if (btnSimpan) {
        btnSimpan.innerHTML = indeksSedangDiedit !== -1 ? "Update Transaksi" : "Simpan Transaksi";
    }
    if (btnBatal) {
        btnBatal.style.display = indeksSedangDiedit !== -1 ? "inline-block" : "none";
    }
}

function mulaiEditTransaksi(indeks) {
    if (indeks < 0 || indeks >= daftarNominal.length) {
        return;
    }

    var elJenis = document.getElementById("jenis");
    var elNominal = document.getElementById("nominal");
    var elKeterangan = document.getElementById("keterangan");
    var elKategori = document.getElementById("kategori");
    var elTanggal = document.getElementById("tanggal");

    if (!elJenis || !elNominal || !elKeterangan || !elKategori || !elTanggal) {
        window.location.href = "catat.html?edit=" + indeks;
        return;
    }

    indeksSedangDiedit = indeks;
    elJenis.value = daftarJenis[indeks] || "masuk";
    elNominal.value = daftarNominal[indeks];
    elKeterangan.value = daftarKeterangan[indeks] || "";
    elKategori.value = daftarKategori[indeks] || "Lainnya";
    elTanggal.value = (daftarTanggal[indeks] && daftarTanggal[indeks] !== "-") ? daftarTanggal[indeks] : "";

    infoJenis();
    sinkronkanTombolEditForm();
    elNominal.focus();
}

function batalEditTransaksi() {
    if (indeksSedangDiedit === -1) {
        return;
    }
    indeksSedangDiedit = -1;
    sinkronkanTombolEditForm();
    var elNominal = document.getElementById("nominal");
    var elKeterangan = document.getElementById("keterangan");
    if (elNominal) { elNominal.value = ""; }
    if (elKeterangan) { elKeterangan.value = ""; }
    isiTanggalBawaan();
}

function toggleLihatPassword(idInput, idIkon) {
    var elInput = document.getElementById(idInput);
    var elIkon = document.getElementById(idIkon);
    if (!elInput) {
        return;
    }
    if (elInput.type === "password") {
        elInput.type = "text";
        if (elIkon) {
            elIkon.className = "bx bx-show";
        }
    } else {
        elInput.type = "password";
        if (elIkon) {
            elIkon.className = "bx bx-hide";
        }
    }
}

function prosesRegister() {
    var elNama = document.getElementById("reg-nama");
    var elUser = document.getElementById("reg-username");
    var elPass = document.getElementById("reg-password");
    var elKonf = document.getElementById("reg-konfirmasi");

    var nama = elNama ? elNama.value.trim() : "";
    var username = elUser ? elUser.value.trim() : "";
    var password = elPass ? elPass.value : "";
    var konfirmasi = elKonf ? elKonf.value : "";

    if (nama === "") {
        alert("Nama lengkap tidak boleh kosong.");
        if (elNama) { elNama.focus(); }
        return;
    }

    if (username === "") {
        alert("Username tidak boleh kosong.");
        if (elUser) { elUser.focus(); }
        return;
    }

    if (password === "") {
        alert("Password tidak boleh kosong.");
        if (elPass) { elPass.focus(); }
        return;
    }

    if (password.length < 8) {
    alert("Password minimal 8 karakter.");
    if (elPass) { elPass.focus(); }
    return;
}

    if (password !== konfirmasi) {
        alert("Konfirmasi password tidak cocok.");
        if (elKonf) { elKonf.focus(); }
        return;
    }

    var daftarAkun = ambilDaftarAkun();
    var idx;
    for (idx = 0; idx < daftarAkun.length; idx = idx + 1) {
        if (daftarAkun[idx].username.toLowerCase() === username.toLowerCase()) {
            alert("Username sudah terdaftar. Gunakan username lain.");
            if (elUser) { elUser.focus(); }
            return;
        }
    }

    daftarAkun.push({
        nama: nama,
        username: username,
        password: password
    });
    simpanDaftarAkun(daftarAkun);

    alert("Registrasi berhasil! Silakan login.");
    window.location.href = "index.html";
}

function prosesLogin() {
    var elUser = document.getElementById("login-username");
    var elPass = document.getElementById("login-password");
    var elIngat = document.getElementById("login-ingat");

    var username = elUser ? elUser.value.trim() : "";
    var password = elPass ? elPass.value : "";
    var ingatSaya = elIngat ? elIngat.checked : false;

    if (username === "" || password === "") {
        alert("Masukkan username dan password.");
        return;
    }

    var daftarAkun = ambilDaftarAkun();
    var idx;
    for (idx = 0; idx < daftarAkun.length; idx = idx + 1) {
        if (
            daftarAkun[idx].username.toLowerCase() === username.toLowerCase() &&
            daftarAkun[idx].password === password
        ) {
            localStorage.setItem(KUNCI_SESI, JSON.stringify({
                nama: daftarAkun[idx].nama,
                username: daftarAkun[idx].username,
                ingat: ingatSaya
            }));
            alert("Login berhasil! Selamat datang, " + daftarAkun[idx].nama + ".");
            window.location.href = "dashboard.html";
            return;
        }
    }

    alert("Username atau password salah.");
}

function prosesLogout() {
    localStorage.removeItem(KUNCI_SESI);
    tutupMenuProfil();
    alert("Anda telah logout.");
    window.location.href = "index.html";
}

function perbaruiStatusAkun() {
    var sesi = ambilSesiAktif();
    var daftarAkun = ambilDaftarAkun();
    var elStatus = document.getElementById("status-akun");
    var elSapaan = document.getElementById("sapaan-profil");
    var btnLogout = document.getElementById("tombol-logout");
    var elInisial = document.getElementById("inisial-profil");
    var elKartuAktif = document.getElementById("kartu-akun-aktif");
    var elDaftarLain = document.getElementById("daftar-akun-tersimpan");
    var elLoginUser = document.getElementById("login-username");
    var elLoginIngat = document.getElementById("login-ingat");

    if (elLoginUser && sesi && sesi.ingat && sesi.username) {
        elLoginUser.value = sesi.username;
        if (elLoginIngat) {
            elLoginIngat.checked = true;
        }
    }

    if (elSapaan) {
        if (sesi && sesi.username) {
            elSapaan.innerHTML = "hi, " + escapeHTML(sesi.username);
        } else {
            elSapaan.innerHTML = "hi, tamu";
        }
    }

    if (elInisial) {
        if (sesi && sesi.nama) {
            elInisial.innerHTML = escapeHTML(ambilInisial(sesi.nama));
        } else {
            elInisial.innerHTML = "?";
        }
    }

    if (elStatus) {
        if (sesi && sesi.username) {
            elStatus.innerHTML = "Akun aktif";
        } else {
            elStatus.innerHTML = "Mode tamu";
        }
    }

    if (elKartuAktif) {
        if (sesi && sesi.username) {
            elKartuAktif.innerHTML =
                "<div class='avatar-mini-bulet'>" + escapeHTML(ambilInisial(sesi.nama)) + "</div>" +
                "<div class='info-akun-teks'>" +
                "<div class='nama-akun-teks'>" + escapeHTML(sesi.nama) + "</div>" +
                "<div class='sub-akun-teks'>@" + escapeHTML(sesi.username) + "</div>" +
                "</div>";
        } else {
            elKartuAktif.innerHTML =
                "<div class='avatar-mini-bulet'>?</div>" +
                "<div class='info-akun-teks'>" +
                "<div class='nama-akun-teks'>Tamu</div>" +
                "<div class='sub-akun-teks'>Belum masuk akun</div>" +
                "</div>";
        }
    }

    if (elDaftarLain) {
        var htmlLain = "";
        var i;
        for (i = 0; i < daftarAkun.length; i = i + 1) {
            var aktifUsername = sesi && sesi.username ? sesi.username.toLowerCase() : "";
            if (daftarAkun[i].username.toLowerCase() !== aktifUsername) {
                htmlLain = htmlLain +
                    "<div style='display:flex; gap:6px; align-items:center;'>" +
                    "<button type='button' class='item-akun-lain' style='flex:1;' onclick=\"gantiAkunCepat('" + escapeHTML(daftarAkun[i].username) + "')\">" +
                    "Ganti ke: <strong>" + escapeHTML(daftarAkun[i].nama) + "</strong> (@" + escapeHTML(daftarAkun[i].username) + ")" +
                    "</button>" +
                    "<button type='button' class='item-akun-lain' style='width:auto; color:#fda4af;' onclick=\"hapusAkun('" + escapeHTML(daftarAkun[i].username) + "')\">" +
                    "Hapus" +
                    "</button>" +
                    "</div>";
            }
        }
        elDaftarLain.innerHTML = htmlLain;
    }

    if (btnLogout) {
        if (sesi && sesi.username) {
            btnLogout.style.display = "block";
        } else {
            btnLogout.style.display = "none";
        }
    }
}

function isiTanggalBawaan() {
    var inputTanggal = document.getElementById("tanggal");
    if (!inputTanggal || inputTanggal.value !== "") {
        return;
    }

    var hariIni = new Date();
    var tahun = hariIni.getFullYear();
    var bulan = String(hariIni.getMonth() + 1).padStart(2, "0");
    var tanggalHari = String(hariIni.getDate()).padStart(2, "0");
    inputTanggal.value = tahun + "-" + bulan + "-" + tanggalHari;
}

function muatData() {
    var tersimpan = localStorage.getItem(KUNCI_PENYIMPANAN);

    if (tersimpan !== null) {
        try {
            var dataParsed = JSON.parse(tersimpan);
            daftarJenis = dataParsed.jenis || [];
            daftarKategori = dataParsed.kategori || [];
            daftarKeterangan = dataParsed.keterangan || [];
            daftarNominal = dataParsed.nominal || [];
            daftarTanggal = dataParsed.tanggal || [];

            while (daftarTanggal.length < daftarNominal.length) {
                daftarTanggal.push("-");
            }
        } catch (err) {
            daftarJenis = [];
            daftarKategori = [];
            daftarKeterangan = [];
            daftarNominal = [];
            daftarTanggal = [];
        }
    }
}

function simpanData() {
    var paketData = {
        jenis: daftarJenis,
        kategori: daftarKategori,
        keterangan: daftarKeterangan,
        nominal: daftarNominal,
        tanggal: daftarTanggal
    };

    localStorage.setItem(KUNCI_PENYIMPANAN, JSON.stringify(paketData));
}

function infoJenis() {
    var jenis = document.getElementById("jenis").value;
    var info = document.getElementById("info-jenis");

    if (!info) {
        return;
    }

    if (jenis === "masuk") {
        info.innerHTML = "Arus kas masuk (menambah saldo).";
    } else {
        info.innerHTML = "Arus kas keluar (mengurangi saldo).";
    }
}

function tambahTransaksi() {
    var jenis = document.getElementById("jenis").value;
    var nominal = parseInt(document.getElementById("nominal").value, 10);
    var keterangan = document.getElementById("keterangan").value.trim();
    var kategori = document.getElementById("kategori").value;
    var elemenTanggal = document.getElementById("tanggal");
    var tanggal = elemenTanggal && elemenTanggal.value ? elemenTanggal.value : "-";

    if (isNaN(nominal) || nominal <= 0) {
        alert("Masukkan nominal transaksi yang valid (lebih dari 0).");
        document.getElementById("nominal").focus();
        return;
    }

    if (keterangan === "") {
        alert("Keterangan transaksi tidak boleh kosong.");
        document.getElementById("keterangan").focus();
        return;
    }

    var sedangEdit = indeksSedangDiedit !== -1;

    if (sedangEdit) {
        daftarJenis[indeksSedangDiedit] = jenis;
        daftarNominal[indeksSedangDiedit] = nominal;
        daftarKeterangan[indeksSedangDiedit] = keterangan;
        daftarKategori[indeksSedangDiedit] = kategori;
        daftarTanggal[indeksSedangDiedit] = tanggal;
        indeksSedangDiedit = -1;
    } else {
        daftarJenis.push(jenis);
        daftarNominal.push(nominal);
        daftarKeterangan.push(keterangan);
        daftarKategori.push(kategori);
        daftarTanggal.push(tanggal);
    }

    simpanData();
    perbaruiTampilan();
    sinkronkanTombolEditForm();

    document.getElementById("nominal").value = "";
    document.getElementById("keterangan").value = "";
    isiTanggalBawaan();
    alert(sedangEdit ? "Transaksi berhasil diperbarui." : "Transaksi berhasil disimpan.");
}

function hapusSatuTransaksi(indeks) {
    if (indeks < 0 || indeks >= daftarNominal.length) {
        return;
    }

    if (confirm("Hapus transaksi nomor " + (indeks + 1) + "?")) {
        daftarJenis.splice(indeks, 1);
        daftarKategori.splice(indeks, 1);
        daftarKeterangan.splice(indeks, 1);
        daftarNominal.splice(indeks, 1);
        daftarTanggal.splice(indeks, 1);

        if (indeksSedangDiedit === indeks) {
            indeksSedangDiedit = -1;
        } else if (indeksSedangDiedit > indeks) {
            indeksSedangDiedit = indeksSedangDiedit - 1;
        }
        sinkronkanTombolEditForm();

        simpanData();
        perbaruiTampilan();
    }
}

function perbaruiTampilan() {
    var totalMasuk = 0;
    var totalKeluar = 0;
    var barisTabel = "";
    var jumlahBarisTampil = 0;
    var filterJenisEl = document.getElementById("filter-jenis");
    var filterKategoriEl = document.getElementById("filter-kategori");
    var filterJenis = filterJenisEl ? filterJenisEl.value : "semua";
    var filterKategori = filterKategoriEl ? filterKategoriEl.value : "semua";
    var i;

    for (i = 0; i < daftarNominal.length; i = i + 1) {
        var labelJenis = "";
        if (daftarJenis[i] === "masuk") {
            totalMasuk = totalMasuk + daftarNominal[i];
            labelJenis = "Pemasukan";
        } else {
            totalKeluar = totalKeluar + daftarNominal[i];
            labelJenis = "Pengeluaran";
        }

        var cocokJenis = (filterJenis === "semua") || (daftarJenis[i] === filterJenis);
        var cocokKategori = (filterKategori === "semua") || (daftarKategori[i] === filterKategori);

        if (cocokJenis && cocokKategori) {
            jumlahBarisTampil = jumlahBarisTampil + 1;
            var tglTampil = daftarTanggal[i] ? escapeHTML(daftarTanggal[i]) : "-";

            barisTabel = barisTabel +
                "<tr>" +
                "<td>" + jumlahBarisTampil + "</td>" +
                "<td>" + tglTampil + "</td>" +
                "<td>" + labelJenis + "</td>" +
                "<td>" + escapeHTML(daftarKategori[i]) + "</td>" +
                "<td>" + escapeHTML(daftarKeterangan[i]) + "</td>" +
                "<td>" + formatRupiah(daftarNominal[i]) + "</td>" +
                "<td class='kolom-aksi'>" +
                "<button type='button' class='tombol-edit-kecil' onclick='mulaiEditTransaksi(" + i + ")'>Edit</button>" +
                "<button type='button' class='tombol-hapus-kecil' onclick='hapusSatuTransaksi(" + i + ")'>Hapus</button>" +
                "</td>" +
                "</tr>";
        }
    }

    if (jumlahBarisTampil === 0) {
        barisTabel = "<tr><td colspan='7' class='tengah'>Belum ada data transaksi.</td></tr>";
    }

    var saldoBersih = totalMasuk - totalKeluar;
    var rasioTeks = "Rasio Tabungan: 0%";
    var statusTeks = "Belum ada transaksi";

    if (totalMasuk > 0) {
        var rasioPersen = Math.round((saldoBersih / totalMasuk) * 100);
        rasioTeks = "Rasio Tabungan: " + rasioPersen + "%";
    }

    if (totalMasuk === 0 && totalKeluar === 0) {
        statusTeks = "Belum ada transaksi";
    } else if (saldoBersih > 0) {
        statusTeks = "Pemasukan lebih besar dari pengeluaran";
    } else if (saldoBersih === 0) {
        statusTeks = "Pemasukan dan pengeluaran seimbang";
    } else {
        statusTeks = "Pengeluaran melebihi pemasukan";
    }

    var tampilSaldo = document.getElementById("tampil-saldo");
    var tampilMasuk = document.getElementById("tampil-masuk");
    var tampilKeluar = document.getElementById("tampil-keluar");
    var badgeRasio = document.getElementById("badge-rasio");

    if (tampilSaldo) {
        tampilSaldo.innerHTML = formatRupiah(saldoBersih);
    }
    var notifMinus = document.getElementById("notifikasi-saldo-minus");
    if (tampilSaldo) {
        if (saldoBersih < 0) {
            tampilSaldo.className = "nominal-besar saldo-minus";
        } else {
            tampilSaldo.className = "nominal-besar";
        }
    }
    if (notifMinus) {
        if (saldoBersih < 0) {
            notifMinus.innerHTML = "PERINGATAN: SALDO MINUS, PENGELUARAN MELEBIHI PEMASUKKAN!!";
            notifMinus.className = "notifikasi-minus notifikasi-minus-aktif";
        } else {
            notifMinus.innerHTML = "";
            notifMinus.className = "notifikasi-minus";
        }
    }
    if (tampilMasuk) {
        tampilMasuk.innerHTML = formatRupiah(totalMasuk);
    }
    if (tampilKeluar) {
        tampilKeluar.innerHTML = formatRupiah(totalKeluar);
    }
    if (badgeRasio) {
        badgeRasio.innerHTML = rasioTeks;
    }

    var ringkasMasuk = document.getElementById("ringkas-masuk");
    var ringkasKeluar = document.getElementById("ringkas-keluar");
    var ringkasSaldo = document.getElementById("ringkas-saldo");
    var tampilStatus = document.getElementById("tampil-status");

    if (ringkasMasuk) {
        ringkasMasuk.innerHTML = formatRupiah(totalMasuk);
    }
    if (ringkasKeluar) {
        ringkasKeluar.innerHTML = formatRupiah(totalKeluar);
    }
    if (ringkasSaldo) {
        ringkasSaldo.innerHTML = formatRupiah(saldoBersih);
    }
    if (tampilStatus) {
        tampilStatus.innerHTML = statusTeks;
    }

    var isiTabel = document.getElementById("isi-tabel");
    if (isiTabel) {
        isiTabel.innerHTML = barisTabel;
    }

    gambarGrafikBatang(totalMasuk, totalKeluar);
    gambarGrafikKategori();

    var daftarNamaKatProgres = ["Makanan", "Transportasi", "Kuliah", "Uang Saku", "Lainnya"];
    var totalKeluarKatProgres = [0, 0, 0, 0, 0];
    var p;
    var q;
    for (p = 0; p < daftarNominal.length; p = p + 1) {
        if (daftarJenis[p] === "keluar") {
            for (q = 0; q < daftarNamaKatProgres.length; q = q + 1) {
                if (daftarKategori[p] === daftarNamaKatProgres[q]) {
                    totalKeluarKatProgres[q] = totalKeluarKatProgres[q] + daftarNominal[p];
                }
            }
        }
    }
    gambarProgresAnggaranDanTarget(saldoBersih, totalKeluarKatProgres);
}

function gambarGrafikBatang(totalMasuk, totalKeluar) {
    var wadah = document.getElementById("wadah-grafik");
    if (!wadah) {
        return;
    }

    var totalSemua = totalMasuk + totalKeluar;
    if (totalSemua === 0) {
        wadah.innerHTML = "<p class='tengah'>Belum ada data untuk ditampilkan pada grafik.</p>";
        return;
    }

    var judulItem = ["Total Pemasukan", "Total Pengeluaran"];
    var nilaiItem = [totalMasuk, totalKeluar];
    var kelasBatang = ["batang-masuk", "batang-keluar"];
    var hasilHTML = "";
    var j;

    for (j = 0; j < judulItem.length; j = j + 1) {
        var persen = Math.round((nilaiItem[j] / totalSemua) * 100);
        hasilHTML = hasilHTML +
            "<div class='baris-grafik'>" +
            "<div class='label-grafik'>" + judulItem[j] + ": " + formatRupiah(nilaiItem[j]) + " (" + persen + "%)</div>" +
            "<div class='jalur-batang'>" +
            "<div class='" + kelasBatang[j] + "' style='width: " + persen + "%;'></div>" +
            "</div>" +
            "</div>";
    }

    wadah.innerHTML = hasilHTML;
}

function gambarGrafikKategori() {
    var wadahKategori = document.getElementById("wadah-grafik-kategori");
    if (!wadahKategori) {
        return;
    }

    if (daftarNominal.length === 0) {
        wadahKategori.innerHTML = "<p class='tengah'>Belum ada data untuk ditampilkan pada grafik.</p>";
        return;
    }

    var daftarNamaKategori = ["Makanan", "Transportasi", "Kuliah", "Uang Saku", "Lainnya"];
    var totalMasukKategori = [0, 0, 0, 0, 0];
    var totalKeluarKategori = [0, 0, 0, 0, 0];
    var totalKeseluruhan = 0;
    var k;
    var m;

    for (k = 0; k < daftarNominal.length; k = k + 1) {
        totalKeseluruhan = totalKeseluruhan + daftarNominal[k];
        for (m = 0; m < daftarNamaKategori.length; m = m + 1) {
            if (daftarKategori[k] === daftarNamaKategori[m]) {
                if (daftarJenis[k] === "masuk") {
                    totalMasukKategori[m] = totalMasukKategori[m] + daftarNominal[k];
                } else {
                    totalKeluarKategori[m] = totalKeluarKategori[m] + daftarNominal[k];
                }
            }
        }
    }

    var hasilHTML = "";
    for (m = 0; m < daftarNamaKategori.length; m = m + 1) {
        var totalKat = totalMasukKategori[m] + totalKeluarKategori[m];
        var persenKat = totalKeseluruhan > 0 ? Math.round((totalKat / totalKeseluruhan) * 100) : 0;
        var kelasBatangKat = totalMasukKategori[m] >= totalKeluarKategori[m] ? "batang-masuk" : "batang-keluar";

        hasilHTML = hasilHTML +
            "<div class='baris-grafik'>" +
            "<div class='label-grafik'>" + escapeHTML(daftarNamaKategori[m]) + " — Masuk: " + formatRupiah(totalMasukKategori[m]) + " | Keluar: " + formatRupiah(totalKeluarKategori[m]) + " (" + persenKat + "%)</div>" +
            "<div class='jalur-batang'>" +
            "<div class='" + kelasBatangKat + "' style='width: " + persenKat + "%;'></div>" +
            "</div>" +
            "</div>";
    }

    wadahKategori.innerHTML = hasilHTML;
}

function hapusSemua() {
    if (daftarNominal.length === 0) {
        alert("Tidak ada data untuk dihapus.");
        return;
    }

    if (confirm("Hapus semua data transaksi?")) {
        daftarJenis = [];
        daftarKategori = [];
        daftarKeterangan = [];
        daftarNominal = [];
        daftarTanggal = [];
        indeksSedangDiedit = -1;
        sinkronkanTombolEditForm();
        localStorage.removeItem(KUNCI_PENYIMPANAN);
        perbaruiTampilan();
        alert("Semua data transaksi telah dihapus.");
    }
}

if (wajibLoginDulu()) {
    muatData();
    muatAnggaran();
    isiTanggalBawaan();
    isiFormAnggaran();
    perbaruiStatusAkun();
    perbaruiTampilan();
    perbaruiHalamanProfil();

    var params = new URLSearchParams(window.location.search);
    var editParam = params.get("edit");
    if (editParam !== null) {
        var idxEdit = parseInt(editParam, 10);
        if (!isNaN(idxEdit) && idxEdit >= 0 && idxEdit < daftarNominal.length && document.getElementById("nominal")) {
            mulaiEditTransaksi(idxEdit);
        }
    }
}