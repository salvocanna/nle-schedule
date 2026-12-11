export const CSS = /* css */ `
:host{display:block;--fg:var(--primary-text-color,#1f2328);--fg2:var(--secondary-text-color,#6b7280);--bg:var(--ha-card-background,var(--card-background-color,#fff));--line:var(--divider-color,rgba(127,127,127,.22));--acc:var(--primary-color,#03a9f4);--err:var(--error-color,#db4437);font-family:var(--paper-font-body1_-_font-family,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);color:var(--fg)}
*{box-sizing:border-box}
.card{background:var(--bg);border-radius:var(--ha-card-border-radius,12px);border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--line));box-shadow:var(--ha-card-box-shadow,none);overflow:hidden;position:relative;-webkit-tap-highlight-color:transparent}
.hero{position:relative;display:flex;align-items:center;gap:14px;padding:14px 16px 10px;--tc:var(--acc)}
.hero::before{content:"";position:absolute;inset:-40px -10px auto -40px;height:170px;background:radial-gradient(closest-side,color-mix(in srgb,var(--tc) 22%,transparent),transparent);pointer-events:none}
.dial{position:relative;width:92px;height:92px;flex:none}
.dial svg{width:100%;height:100%;overflow:visible}
.dial circle{fill:none;stroke-width:9;stroke-linecap:butt}
.dial .track{stroke:color-mix(in srgb,var(--fg) 8%,transparent)}
.arcs{transform:rotate(-90deg);transform-origin:50px 50px}
.dial .nowdot{fill:var(--bg);stroke:var(--fg);stroke-width:3}
.roomt{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.roomt b{font-size:21px;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.roomt span{font-size:10px;color:var(--fg2);margin-top:3px;text-transform:uppercase;letter-spacing:.08em}
.htxt{position:relative;min-width:0;display:flex;flex-direction:column;gap:3px}
.htitle{font-size:13px;color:var(--fg2);font-weight:500;letter-spacing:.02em}
.mode{display:flex;align-items:center;gap:6px;font-size:15px;font-weight:500}
.mode.heat{color:var(--tc)}
.mode.ovr{color:var(--acc)}
.ico{width:18px;height:18px;fill:currentColor;flex:none}
.flame{transform-origin:50% 90%;animation:flick 1.6s ease-in-out infinite}
@keyframes flick{0%,100%{transform:scale(1) rotate(-2deg)}35%{transform:scale(1.08,.94) rotate(2deg)}70%{transform:scale(.95,1.07) rotate(-1deg)}}
.moon{opacity:.8}
.tgt{display:flex;align-items:baseline;flex-wrap:wrap;column-gap:8px}
.tgt b{font-size:30px;font-weight:600;letter-spacing:-.03em;color:var(--tc);line-height:1.05}
.tgt span{font-size:12.5px;color:var(--fg2)}
.week{position:relative;contain:layout paint}
.day{position:absolute;left:0;right:0;top:0;height:0;will-change:transform}
.day+.day .head::before{content:"";position:absolute;left:16px;right:16px;top:0;border-top:1px solid var(--line)}
.head{position:absolute;left:0;right:0;top:0;height:52px;display:flex;align-items:flex-start;gap:10px;padding:16px 16px 0;margin:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation;z-index:3}
.head:focus-visible{outline:2px solid var(--acc);outline-offset:-4px;border-radius:10px}
.dname{font-size:14px;font-weight:600;width:34px;flex:none;line-height:20px}
.dsub{font-size:12.5px;color:var(--fg2);opacity:0;transition:opacity .2s;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
.open .dsub{opacity:1}
.chev{display:none}
.open .chev,.head:hover .chev{display:inline-block}
.chev{margin-left:auto;width:20px;text-align:center;font-size:20px;line-height:20px;color:var(--fg2);will-change:transform}
.clip{position:absolute;top:0;overflow:hidden;pointer-events:none;z-index:1}
.seg{position:absolute;left:0;top:0;width:100px;transform-origin:0 100%;background:linear-gradient(to bottom,color-mix(in srgb,var(--c) 50%,transparent),color-mix(in srgb,var(--c) 10%,transparent))}
.cap{position:absolute;left:0;top:0;width:100px;height:3px;border-radius:2px;transform-origin:0 0}
.origline{position:absolute;left:0;top:-1px;width:100px;height:0;border-top:2px dashed var(--fg2);opacity:0;transform-origin:0 0;transition:opacity .15s}
.nowline{position:absolute;left:0;top:0;width:2px;height:100px;margin-left:-1px;background:var(--fg);opacity:0;transform-origin:0 0;border-radius:1px}
.layer{position:absolute;left:0;right:0;z-index:4;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;pointer-events:none}
.bubbles{position:absolute;left:0;top:0;z-index:5;pointer-events:none}
.bub{position:absolute;left:0;top:0;width:44px;height:44px;opacity:0;outline:none;border-radius:50%}
.dot{position:absolute;left:5px;top:5px;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 70%,#fff),var(--c) 70%);display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.02em;box-shadow:0 1px 3px rgba(0,0,0,.25),0 0 0 2px var(--bg);text-shadow:0 1px 1px rgba(0,0,0,.25)}
.bub.compact .dot{left:14px;top:14px;width:16px;height:16px}
.bub.compact .lbl{display:none}
.bub.sel .dot,.bub:focus-visible .dot{box-shadow:0 0 0 2px var(--bg),0 0 0 4.5px var(--c),0 4px 16px color-mix(in srgb,var(--c) 60%,transparent)}
.ripple{position:absolute;left:0;top:0;width:44px;height:44px;border-radius:50%;border:2px solid var(--c);opacity:0;pointer-events:none}
.halo{position:absolute;left:0;top:0;width:44px;height:44px;border-radius:50%;background:var(--fg);opacity:0;z-index:-1}
.tick{position:absolute;left:0;top:0;width:24px;text-align:center;font-size:11px;color:var(--fg2);font-variant-numeric:tabular-nums;opacity:0;pointer-events:none}
.insp{position:absolute;left:12px;right:12px;display:flex;flex-direction:column;justify-content:center;gap:6px;visibility:hidden;z-index:4}
.irow{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;min-width:0}
.ihint{flex:1;min-width:0;font-size:12.5px;color:var(--fg2);line-height:1.35}
.grp{display:flex;align-items:center;background:color-mix(in srgb,var(--fg) 6%,transparent);border-radius:22px}
.val{white-space:nowrap;min-width:56px;text-align:center;font-variant-numeric:tabular-nums;font-size:15px;font-weight:500}
.val.temp{font-size:18px;min-width:56px}
.ib,.chip{min-width:44px;height:44px;border:0;border-radius:22px;background:transparent;color:inherit;font:inherit;font-size:20px;cursor:pointer;touch-action:manipulation;transition:background-color .15s,transform .12s}
.ib:active,.chip:active{transform:scale(.94)}
.ib:disabled{opacity:.3;cursor:default}
.ib:focus-visible,.chip:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.ib.danger{font-size:14px;color:var(--err);padding:0 14px;margin-left:auto}
.insp.narrow .ib.danger{margin-left:auto}
.chip{font-size:14px;padding:0 14px;background:color-mix(in srgb,var(--fg) 7%,transparent);white-space:nowrap}
.chip.ghost{background:transparent;border:1px solid var(--line)}
.chip.primary{background:var(--acc);color:var(--text-primary-color,#fff)}
.chip:disabled{opacity:.5}
.readout{position:absolute;left:0;top:0;width:88px;padding:6px 0 7px;border-radius:16px;background:linear-gradient(160deg,color-mix(in srgb,var(--c,#888) 80%,#fff),var(--c,#888));color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.25);text-align:center;pointer-events:none;opacity:0;z-index:10;display:flex;flex-direction:column;will-change:transform,opacity;box-shadow:0 6px 20px rgba(0,0,0,.25)}
.readout b{display:block;font-size:22px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.1}
.readout span{font-size:10.5px;opacity:.75}
.readout.bound{background:var(--err)}
.bar{display:flex;align-items:center;gap:6px;padding:8px 12px 10px;border-top:1px solid var(--line);min-height:62px;flex-wrap:wrap}
.bar .count{font-weight:600;font-size:14px;margin-right:auto;display:inline-block;transform-origin:0 50%}
.bar.on{background:color-mix(in srgb,var(--acc) 7%,transparent)}
.fly{position:absolute;left:0;top:0;z-index:20;padding:5px 10px;border-radius:14px;font-size:13px;font-weight:600;color:#fff;background:var(--c);box-shadow:0 4px 14px color-mix(in srgb,var(--c) 55%,transparent);pointer-events:none;white-space:nowrap;opacity:0}
.bar .muted{color:var(--fg2);font-size:13px}
.preview{padding:4px 16px 14px;display:none;will-change:transform,opacity}
.ptitle{font-size:12px;color:var(--fg2);margin:4px 0 6px}
.plist{margin:0 0 8px;padding:0;list-style:none;font-size:13.5px;font-variant-numeric:tabular-nums}
.plist li{padding:3px 0}
.plist li.added::before{content:"+ ";color:#2e9d57}
.plist li.removed::before{content:"− ";color:var(--err)}
.plist li.changed::before{content:"~ ";color:var(--acc)}
.json{margin:0;max-height:180px;overflow:auto;font-size:11px;background:color-mix(in srgb,var(--fg) 5%,transparent);padding:8px;border-radius:8px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media (prefers-reduced-motion:reduce){.flame{animation:none}.ib:active,.chip:active{transform:none}}
`;
