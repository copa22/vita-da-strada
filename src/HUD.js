export class HUD {
  constructor() {
    this.cash = 0;
    this.ctx = document.getElementById('radar').getContext('2d');
    this.hint = document.getElementById('contextHint');
    this.toastTimer = 0;
  }
  showGame() {
    document.getElementById('hud').classList.add('visible');
    document.getElementById('mobileControls').classList.add('visible');
    document.getElementById('radarWrap').classList.add('visible');
    document.getElementById('intro').classList.add('hidden');
  }
  setObjective(title, label = 'OBIETTIVO ATTUALE') {
    document.getElementById('missionLabel').textContent = label;
    document.getElementById('objective').textContent = title;
  }
  setCash(amount) {
    this.cash = amount;
    document.getElementById('cashValue').textContent = '€ ' + amount.toLocaleString('it-IT');
  }
  setWanted(active) {
    document.getElementById('wanted').classList.toggle('visible', active);
  }
  hintText(text) {
    this.hint.textContent = text;
    this.hint.classList.toggle('visible', !!text);
  }
  toast(text) {
    const element = document.getElementById('toast');
    element.textContent = text;
    element.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => element.classList.remove('visible'), 2300);
  }
  loading(text) {
    document.getElementById('loadingStatus').textContent = text;
  }

  drawRadar(position, heading, target, policePosition, wanted) {
    const ctx = this.ctx, w = 220, h = 220, cx = 110, cy = 110, scale = 1.18;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, 107, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#17232a'; ctx.fillRect(0, 0, w, h);

    // Nord fisso: la mappa non ruota quando il giocatore gira la telecamera.
    ctx.strokeStyle = '#53616a'; ctx.lineWidth = 9;
    for (let road = -96; road <= 96; road += 48) {
      const px = cx + (road - position.x) * scale;
      const py = cy + (road - position.z) * scale;
      if (px > -10 && px < 230) { ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke(); }
      if (py > -10 && py < 230) { ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke(); }
    }
    ctx.fillStyle = '#a59f8e';
    for (let x = -96; x <= 96; x += 16) {
      for (let z = -96; z <= 96; z += 16) {
        const px = cx + (x - position.x) * scale;
        const py = cy + (z - position.z) * scale;
        if (px > 4 && px < 216 && py > 4 && py < 216) ctx.fillRect(px - 3.2, py - 3.2, 6.4, 6.4);
      }
    }
    if (target) {
      const tx = cx + (target.x - position.x) * scale;
      const ty = cy + (target.z - position.z) * scale;
      if (tx > 5 && tx < 215 && ty > 5 && ty < 215) {
        ctx.fillStyle = '#efbd70'; ctx.beginPath(); ctx.arc(tx, ty, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f5d9a8'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    }
    if (wanted && policePosition) {
      const px = cx + (policePosition.x - position.x) * scale;
      const py = cy + (policePosition.z - position.z) * scale;
      if (px > 5 && px < 215 && py > 5 && py < 215) {
        ctx.fillStyle = '#f06459'; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // La freccia del giocatore ruota, non l'intera cartografia.
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(heading);
    ctx.fillStyle = '#f8f6ec'; ctx.strokeStyle = '#17232a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
