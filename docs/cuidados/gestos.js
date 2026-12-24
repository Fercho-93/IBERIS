// La prueba comparte escenas y reglas con el juego. Cada ensayo empieza
// con un compañero temporal. No arranca el guardado ni el cliente de red.
(() => {
  const $ = id => document.getElementById(id);
  const names = { lince:'Ascua', buho:'Selene', toro:'Brezal' };
  const box = $('demo'), sound = $('sound');
  const params=new URLSearchParams(location.search);
  for(const [key,id] of [['accion','actions'],['especie','species']]) {
    const value=params.get(key);
    if(Array.from($(id).options).some(o=>o.value===value)) $(id).value=value;
  }
  let stop;
  function show() {
    stop?.();
    const species = $('species').value, choice = $('actions').value;
    const c = IB.newCreature(species, names[species]);
    c.nivel = 5;
    c.nec.hambre = 52;
    c.nec.salud = choice === 'curar' ? 45 : 100;
    c.gustos.panPartido = species !== 'toro';
    c.cuaderno = ['pulso','manto'];
    c.nec.higiene = choice === 'cepillar' ? 100 : 55;
    c.ultimaAventura = 'jugar';
    c.durmiendo = choice === 'despertar';
    const again = () => {
      if (choice === 'dormir' && c.durmiendo) $('actions').value = 'despertar';
      if (choice === 'despertar' && !c.durmiendo) $('actions').value = 'dormir';
      show();
      $('actions').focus({ preventScroll:true });
    };
    if (choice === 'encargos') {
      stop = IB.errand(box, c, () => {}, again);
    } else {
      const mode = {despertar:'dormir',cepillar:'lavar',revisar:'curar'}[choice] || choice;
      const commit = mode === 'pet' ? data => IB.careSession(c,mode)(data) : IB.careSession(c,mode);
      stop = IB.careScene(box, c, mode, IB.careVisit(c,mode,commit), again);
    }
  }
  $('species').onchange = $('actions').onchange = $('reset').onclick = show;
  sound.onclick = () => {
    IB.audio.setEnabled(!IB.audio.enabled());
    sound.setAttribute('aria-pressed',String(IB.audio.enabled()));
    IB.beep();
  };
  document.addEventListener('visibilitychange', () => {
    IB.paused = document.hidden;
    document.dispatchEvent(new Event(IB.paused ? 'iberis:pause' : 'iberis:resume'));
  });
  show();
})();
