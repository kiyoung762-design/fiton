"""핏ON 검수 — 기능 테스트 + 390×844 모바일 스크린샷.

사용:
  python3 tools/verify.py                # 로컬(저장소 폴더) 검수
  BASE=https://kiyoung762-design.github.io/fiton/ python3 tools/verify.py   # 라이브 검수
"""
import asyncio, functools, os, sys, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8151
BASE = os.environ.get('BASE')

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    h = functools.partial(Quiet, directory=ROOT)
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), h)
    return srv

results = {'checks': [], 'errors': []}
def check(name, cond, extra=''):
    results['checks'].append({'name': name, 'ok': bool(cond), 'extra': str(extra)[:300]})
    print(('  OK  ' if cond else ' FAIL ') + name + ((' — ' + str(extra)[:220]) if extra else ''))

async def settle(page):
    """토스트가 사라질 때까지 잠깐 기다려 스크린샷이 깔끔하게 남도록."""
    try:
        await page.wait_for_function("() => { const t=document.getElementById('toast'); return !t || !t.classList.contains('show'); }", timeout=3500)
    except Exception:
        pass

def wire(page, bag, net):
    page.on('console', lambda m: bag.append(('console.' + m.type, m.text)) if m.type == 'error' else None)
    page.on('pageerror', lambda e: bag.append(('pageerror', str(e))))
    page.on('response', lambda r: net.append((r.status, r.url)) if r.status >= 400 else None)
    page.on('requestfailed', lambda r: net.append(('failed', r.url, str(r.failure))))

async def run():
    from playwright.async_api import async_playwright
    srv = None
    if BASE:
        url = BASE
    else:
        srv = serve()
        import threading
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{PORT}/'
    print('BASE:', url)
    os.makedirs(OUT, exist_ok=True)

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(args=['--no-sandbox'])
        errors, net = [], []
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                        is_mobile=True, has_touch=True, timezone_id='Asia/Seoul', locale='ko-KR',
                                        accept_downloads=True)
        page = await ctx.new_page()
        wire(page, errors, net)
        resp = await page.goto(url, wait_until='load')
        print('status', resp.status if resp else None)
        await page.wait_for_timeout(600)

        # ── 1. 첫 화면 (체형 탭) ──
        check('타이틀 핏ON', '핏ON' in (await page.title()), await page.title())
        sw_url = await page.evaluate("async () => { try { const r = await Promise.race([navigator.serviceWorker.ready, new Promise(res => setTimeout(() => res(null), 6000))]); return r && r.active ? r.active.scriptURL : 'no-active'; } catch (e) { return 'ERR'; } }")
        check('서비스 워커 등록', 'sw.js' in str(sw_url), sw_url)
        check('하단 탭 4개', await page.locator('.tab').count() == 4)
        check('기본 탭 = 체형', await page.locator('.tab[data-tab="body"].is-active').count() == 1)
        check('기본 성별 남성', await page.locator('#view .seg-btn[data-gender="m"].is-active').count() == 1)
        check('기본 키/몸무게 175/70', await page.input_value('#heightNum') == '175' and await page.input_value('#weightNum') == '70')
        bmi0 = (await page.inner_text('#bodyAnalysis .bmi-num')).strip()
        type0 = (await page.inner_text('#bodyAnalysis .bmi-type strong')).strip()
        check('BMI 22.9 · 표준', bmi0.startswith('22.9') and type0 == '표준', f'{bmi0} / {type0}')
        check('핏 가이드 3줄', await page.locator('#bodyAnalysis .guide-list li').count() == 3)
        check('체형 실사 모델 사진(표준·남) 로드', await page.evaluate("() => { const i=document.getElementById('bodyModel'); return !!i && i.complete && i.naturalWidth>0 && i.getAttribute('src').indexOf('assets/body/m_standard.jpg') !== -1; }"), await page.get_attribute('#bodyModel', 'src'))
        check('체형 사진 프레임 비율 3:4', await page.evaluate("() => { const f=document.getElementById('bodyFrame').getBoundingClientRect(); return Math.abs(f.width/f.height - 0.75) < 0.03; }"))
        await page.screenshot(path=f'{OUT}/fiton-home.png')

        # ── 2. 키·몸무게 → 체형 분석·체형 사진 실시간 변경 ──
        await page.fill('#weightNum', '92')
        await page.locator('#weightNum').blur()
        await page.wait_for_timeout(500)
        bmi1 = (await page.inner_text('#bodyAnalysis .bmi-num')).strip()
        type1 = (await page.inner_text('#bodyAnalysis .bmi-type strong')).strip()
        check('몸무게 92 → BMI 30.0 · 볼륨', bmi1.startswith('30.0') and type1 == '볼륨·체격 있음', f'{bmi1} / {type1}')
        check('추천 태그 변경 반영(체형 분류 칩)', (await page.inner_text('#bmiPill')).strip() == '볼륨·체격 있음')
        src_broad = await page.get_attribute('#bodyModel', 'src')
        check('92kg → 체형 사진 m_broad로 실제 전환', 'assets/body/m_broad.jpg' in (src_broad or ''), src_broad)
        check('체형 사진 m_broad 로드 완료', await page.evaluate("() => { const i=document.getElementById('bodyModel'); return !!i && i.complete && i.naturalWidth>0; }"))
        check('프레임 배지 = 남성 · 체격 있음 체형', '체격 있음' in (await page.inner_text('#bodyBadge')), await page.inner_text('#bodyBadge'))
        await page.evaluate("() => { const f=document.getElementById('bodyFrame'); window.scrollTo(0, f.getBoundingClientRect().top + window.scrollY - 70); }")
        await settle(page)
        await page.wait_for_timeout(250)
        await page.screenshot(path=f'{OUT}/fiton-body-broad.png')
        broad_shot = os.path.getsize(f'{OUT}/fiton-body-broad.png')

        await page.evaluate('window.scrollTo(0, 0)')
        await page.fill('#weightNum', '52')
        await page.locator('#weightNum').blur()
        await page.wait_for_timeout(500)
        bmi2 = (await page.inner_text('#bodyAnalysis .bmi-num')).strip()
        type2 = (await page.inner_text('#bodyAnalysis .bmi-type strong')).strip()
        check('몸무게 52 → BMI 17.0 · 슬림', bmi2.startswith('17.0') and type2 == '슬림', f'{bmi2} / {type2}')
        src_slim = await page.get_attribute('#bodyModel', 'src')
        check('52kg → 체형 사진 m_slim로 실제 전환', 'assets/body/m_slim.jpg' in (src_slim or ''), src_slim)
        check('m_slim ≠ m_broad (사진 경로 실제 변경)', src_slim != src_broad, f'{src_slim} vs {src_broad}')
        check('체형 사진 m_slim 로드 완료', await page.evaluate("() => { const i=document.getElementById('bodyModel'); return !!i && i.complete && i.naturalWidth>0; }"))
        check('프레임 배지 = 남성 · 슬림 체형', '슬림' in (await page.inner_text('#bodyBadge')), await page.inner_text('#bodyBadge'))
        await page.evaluate("() => { const f=document.getElementById('bodyFrame'); window.scrollTo(0, f.getBoundingClientRect().top + window.scrollY - 70); }")
        await settle(page)
        await page.wait_for_timeout(250)
        await page.screenshot(path=f'{OUT}/fiton-body-slim.png')
        slim_shot = os.path.getsize(f'{OUT}/fiton-body-slim.png')
        check('슬림·체격 있음 스크린샷 저장(390×844)', slim_shot > 20000 and broad_shot > 20000, f'{slim_shot}B / {broad_shot}B')
        try:
            from PIL import Image, ImageChops
            a_im = Image.open(f'{OUT}/fiton-body-slim.png').convert('RGB')
            b_im = Image.open(f'{OUT}/fiton-body-broad.png').convert('RGB')
            check('스크린샷 크기 390×844(@2x)', a_im.size == (780, 1688) and b_im.size == (780, 1688), f'{a_im.size} / {b_im.size}')
            d_im = ImageChops.difference(a_im.resize((195, 422)), b_im.resize((195, 422)))
            diff_px = sum(1 for px in d_im.getdata() if sum(px) > 30)
            check('슬림 vs 체격 있음 화면 픽셀 차이', diff_px > 500, f'diff_px={diff_px}')
        except Exception as ex:
            check('스크린샷 픽셀 비교', False, str(ex))
        await page.evaluate('window.scrollTo(0, 0)')

        # 슬라이더로 키 180
        await page.locator('#heightRange').fill('180')
        await page.locator('#heightRange').dispatch_event('input')
        await page.wait_for_timeout(200)
        h_num = await page.input_value('#heightNum')
        bmi3 = (await page.inner_text('#bodyAnalysis .bmi-num')).strip()
        check('키 슬라이더 180 → 숫자 입력 동기화·BMI 재계산', h_num == '180' and bmi3.startswith('16.0'), f'{h_num} / {bmi3}')
        # 숫자 입력으로 몸무게 75 → 슬림탄탄
        await page.fill('#heightNum', '175')
        await page.locator('#heightNum').blur()
        await page.fill('#weightNum', '75')
        await page.locator('#weightNum').blur()
        await page.wait_for_timeout(400)
        type3 = (await page.inner_text('#bodyAnalysis .bmi-type strong')).strip()
        check('175/75 → BMI 24.5 · 슬림탄탄·근육형', type3 == '슬림탄탄·근육형', type3)
        check('근육형 → 표준 프레임 + 근육형 배지·스케일 보정', 'assets/body/m_standard.jpg' in (await page.get_attribute('#bodyModel', 'src') or '') and '근육형' in (await page.inner_text('#bodyBadge')) and 'scale(' in (await page.get_attribute('#bodyStage', 'style') or ''), await page.get_attribute('#bodyStage', 'style'))
        # 범위 벗어난 값 보정
        await page.fill('#weightNum', '999')
        await page.locator('#weightNum').blur()
        await page.wait_for_timeout(150)
        check('몸무게 999 → 250 보정', await page.input_value('#weightNum') == '250')
        # 기본값 복원 (175/70)
        await page.fill('#weightNum', '70')
        await page.locator('#weightNum').blur()
        await page.wait_for_timeout(450)
        check('70kg 복원 → 표준 체형 사진 m_standard', 'assets/body/m_standard.jpg' in (await page.get_attribute('#bodyModel', 'src') or ''), await page.get_attribute('#bodyModel', 'src'))

        # ── 3. 성별 전환 ──
        await page.click('#view .seg-btn[data-gender="f"]')
        await page.wait_for_timeout(350)
        src_f = await page.get_attribute('#bodyModel', 'src')
        check('여성 전환 → 여성 표준 체형 사진(f_standard)', 'assets/body/f_standard.jpg' in (src_f or ''), src_f)
        check('여성 체형 사진 로드 완료', await page.evaluate("() => { const i=document.getElementById('bodyModel'); return !!i && i.complete && i.naturalWidth>0; }"))
        await page.click('#view .seg-btn[data-gender="m"]')
        await page.wait_for_timeout(350)
        src_m = await page.get_attribute('#bodyModel', 'src')
        check('남성 전환 → 남성 표준 체형 사진(m_standard)', 'assets/body/m_standard.jpg' in (src_m or ''), src_m)
        six = await page.evaluate("""async () => { const files=['m_slim','m_standard','m_broad','f_slim','f_standard','f_broad']; const out=[]; for (const f of files) { out.push(await new Promise(res => { const i=new Image(); i.onload=()=>res(f+' '+i.naturalWidth+'x'+i.naturalHeight); i.onerror=()=>res(f+' ERR'); i.src='assets/body/'+f+'.jpg'; })); } return out; }""")
        check('체형 사진 6장 모두 로드(864×1152)', len(six) == 6 and all(x.endswith('864x1152') for x in six), six)

        # ── 4. 얼굴 사진 업로드 (로컬 미리보기 · 페더 타원 · 크기/상하/좌우 조절) ──
        await page.set_input_files('#faceAlbum', '/workspace/work_fiton/test-face.jpg')
        await page.wait_for_timeout(800)
        check('얼굴 사진 로컬 미리보기(체형 사진 위 타원 오버레이)', await page.locator('#bodyFrame .face-oval.has-photo img').count() == 1)
        check('오버레이가 체형 프레임 안에 위치', await page.locator('#bodyFrame .face-oval[data-face-key]').count() == 1)
        pdata = await page.get_attribute('.face-slot.has-photo img', 'src')
        check('사진은 dataURL(기기 내 처리)', (pdata or '').startswith('data:image/jpeg'), (pdata or '')[:40])
        check('localStorage에 사진 저장', await page.evaluate("() => { try { return JSON.parse(localStorage.getItem('fiton.photo.v1')||'null') ? true : false } catch(e){ return false } }"))
        check('프라이버시 문구 노출', '서버로 전송' in (await page.inner_text('.photo-card')))
        # 페더 타원 마스크 CSS 확인
        mask_info = await page.evaluate("() => { const i=document.querySelector('#bodyFrame .face-oval img'); if(!i) return null; const cs=getComputedStyle(i); return { mask: cs.maskImage || cs.webkitMaskImage || '', radius: cs.borderRadius }; }")
        check('페더 타원 마스크(radial-gradient + 투명 페더 + 50% 타원)', bool(mask_info) and 'radial-gradient' in mask_info['mask'] and 'rgba(0, 0, 0, 0)' in mask_info['mask'] and '50%' in mask_info['radius'], f"{mask_info['radius']} / {mask_info['mask'][:90] if mask_info else ''}")
        # 얼굴 기준 위치 정렬 확인(얼굴 중심 ≈ 프레임 50% / 15%)
        geo0 = await page.evaluate("""() => { const f=document.getElementById('bodyFrame').getBoundingClientRect(); const o=document.querySelector('#bodyFrame .face-oval').getBoundingClientRect(); return { fx:(o.left+o.width/2-f.left)/f.width*100, fy:(o.top+o.height/2-f.top)/f.height*100, fw:o.width/f.width*100, fh:o.height/f.height*100 }; }""")
        check('오버레이 중심이 모델 얼굴에 정렬(50%±4, 15%±4)', abs(geo0['fx'] - 50) < 4 and abs(geo0['fy'] - 15) < 4, geo0)
        check('얼굴 조절 슬라이더 3종(크기·상하·좌우) + 초기화', await page.locator('#faceScale').count() == 1 and await page.locator('#faceDy').count() == 1 and await page.locator('#faceDx').count() == 1 and await page.locator('[data-action="reset-face-adj"]').count() == 1)
        check('슬라이더 초기값 100% / 0 / 0', await page.input_value('#faceScale') == '100' and await page.input_value('#faceDy') == '0' and await page.input_value('#faceDx') == '0', f"{await page.input_value('#faceScale')}/{await page.input_value('#faceDy')}/{await page.input_value('#faceDx')}")
        # 슬라이더 조작 → 오버레이 크기·위치 실시간 변경 + 저장
        await page.locator('#faceScale').fill('128'); await page.locator('#faceScale').dispatch_event('input')
        await page.locator('#faceDy').fill('2.5'); await page.locator('#faceDy').dispatch_event('input')
        await page.locator('#faceDx').fill('-2'); await page.locator('#faceDx').dispatch_event('input')
        await page.wait_for_timeout(200)
        geo1 = await page.evaluate("""() => { const f=document.getElementById('bodyFrame').getBoundingClientRect(); const o=document.querySelector('#bodyFrame .face-oval').getBoundingClientRect(); return { fx:(o.left+o.width/2-f.left)/f.width*100, fy:(o.top+o.height/2-f.top)/f.height*100, fw:o.width/f.width*100, fh:o.height/f.height*100 }; }""")
        check('크기 128% → 오버레이 실제 확대', geo1['fw'] > geo0['fw'] * 1.2 and geo1['fh'] > geo0['fh'] * 1.2, f"{geo0['fw']:.1f}%→{geo1['fw']:.1f}%")
        check('상하 +2.5 / 좌우 -2 → 중심 이동 반영', abs(geo1['fy'] - geo0['fy'] - 2.5) < 0.6 and abs(geo1['fx'] - geo0['fx'] + 2) < 0.6, f"dx {geo1['fx']-geo0['fx']:.2f}, dy {geo1['fy']-geo0['fy']:.2f}")
        adj_saved = await page.evaluate("() => { try { return JSON.parse(localStorage.getItem('fiton.faceadj.v1')||'null'); } catch(e){ return null; } }")
        check('얼굴 조절값 localStorage 저장', adj_saved and abs(adj_saved.get('scale', 0) - 128) < 0.1 and abs(adj_saved.get('dy', 0) - 2.5) < 0.1 and abs(adj_saved.get('dx', 0) + 2) < 0.1, adj_saved)
        check('슬라이더 수치 표시(128% / +2.5 / -2)', (await page.inner_text('#faceScaleOut')).strip() == '128%' and (await page.inner_text('#faceDyOut')).strip() == '+2.5' and (await page.inner_text('#faceDxOut')).strip() == '-2', await page.inner_text('#faceScaleOut'))
        await settle(page)
        await page.evaluate("() => { const f=document.getElementById('bodyFrame'); window.scrollTo(0, f.getBoundingClientRect().top + window.scrollY - 64); }")
        await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/fiton-face-adjust.png')
        check('얼굴 조절 스크린샷 저장', os.path.getsize(f'{OUT}/fiton-face-adjust.png') > 20000, f"{os.path.getsize(f'{OUT}/fiton-face-adjust.png')}B")
        # 초기화 버튼 → 기본값 복원
        await page.locator('[data-action="reset-face-adj"]').click()
        await page.wait_for_timeout(200)
        check('초기화 → 100% / 0 / 0 복원', await page.input_value('#faceScale') == '100' and await page.input_value('#faceDy') == '0' and await page.input_value('#faceDx') == '0')
        # 다시 조절값 적용(코디·새로고침 유지 검증용)
        await page.locator('#faceScale').fill('120'); await page.locator('#faceScale').dispatch_event('input')
        await page.locator('#faceDy').fill('-1'); await page.locator('#faceDy').dispatch_event('input')
        await page.wait_for_timeout(150)
        await settle(page)
        await page.locator('.photo-card').scroll_into_view_if_needed()
        await page.wait_for_timeout(200)
        await page.screenshot(path=f'{OUT}/fiton-body-face.png')

        # ── 5. 코디 탭 ──
        await page.click('[data-action="goto-coordi"]')
        await page.wait_for_timeout(500)
        check('코디 탭 활성', await page.locator('.tab[data-tab="coordi"].is-active').count() == 1)
        check('기본 계절 = 겨울', await page.locator('.chip[data-season="winter"].is-active').count() == 1)
        check('기본 상황 = 전체', await page.locator('.chip[data-situation="all"].is-active').count() == 1)
        check('겨울 남성 코디 2개', await page.locator('.look-card').count() == 2)
        first = page.locator('.look-card').first
        check('코디 카드 아이템 5개', await first.locator('.item').count() == 5)
        links = first.locator('.shop-link')
        check('아이템별 쇼핑 링크 3개×5 = 15', await links.count() == 15)
        hrefs = [await links.nth(i).get_attribute('href') for i in range(await links.count())]
        check('네이버쇼핑 URL', any('search.shopping.naver.com/search/all?query=' in h for h in hrefs), hrefs[0])
        check('무신사 URL', any('musinsa.com/search/musinsa/integration?q=' in h for h in hrefs), hrefs[1])
        cph = [await links.nth(i).get_attribute('href') for i in range(2, 15, 3)]
        check('쿠팡 제휴 URL(link.coupang.com/re/AFFSRP)', all('link.coupang.com/re/AFFSRP?pageKey=' in h for h in cph), cph[0])
        check('모든 쿠팡 링크에 lptag=AF1925764', len(cph) == 5 and all('lptag=AF1925764' in h for h in cph), cph[0][-40:])
        check('한글 키워드 인코딩', all(('%' in h and ' ' not in h) for h in hrefs), unquote(hrefs[0].split('=')[-1]))
        check('새 창 target=_blank', await links.first.get_attribute('target') == '_blank' and await links.first.get_attribute('rel') == 'noopener noreferrer')
        check('어울리는 헤어 2개', await first.locator('.hair-item').count() == 2)
        hair_text = await first.locator('.hair-block').inner_text()
        check('헤어 이름·특징·난이도', '내추럴 콤마 헤어' in hair_text and '난이도' in hair_text and '추천 얼굴형' in hair_text)
        check('내 체형 추천 태그', await first.locator('.body-tag.recommend').count() == 1)
        card_disc = await first.locator('.shop-disclosure').inner_text()
        check('카드에 쿠팡 파트너스 고지', '쿠팡 파트너스 활동' in card_disc and '수수료' in card_disc, card_disc)
        foot_disc = await page.locator('.app-foot .disclosure').inner_text()
        check('앱 푸터 공정위 고지', foot_disc.strip() == '이 앱의 쿠팡 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.', foot_disc)
        check('코디 탭 내 얼굴 적용 토글(role=switch · 기본 ON)', await page.locator('#coordiFaceToggle[role="switch"]').count() == 1 and await page.get_attribute('#coordiFaceToggle', 'aria-checked') == 'true', await page.get_attribute('#coordiFaceToggle', 'aria-checked'))
        check('코디 화보 2장 모두 얼굴 오버레이 적용', await page.locator('.look-card .look-media .look-face').count() == 2)
        look_mask = await page.evaluate("() => { const i=document.querySelector('.look-face img'); if(!i) return ''; const cs=getComputedStyle(i); return (cs.maskImage||cs.webkitMaskImage||''); }")
        check('코디 화보 얼굴도 페더 타원 마스크', 'radial-gradient' in look_mask, look_mask[:80])
        look_geo = await page.evaluate("""() => { const m=document.querySelector('.look-card .look-media'); const o=m.querySelector('.look-face').getBoundingClientRect(); const r=m.getBoundingClientRect(); return { fx:(o.left+o.width/2-r.left)/r.width*100, fy:(o.top+o.height/2-r.top)/r.height*100 }; }""")
        check('코디 화보 얼굴 위치 정렬(50%±5, 15~26% 범위)', abs(look_geo['fx'] - 50) < 5 and 14 < look_geo['fy'] < 27, look_geo)
        await page.locator('#coordiFaceToggle').click()
        await page.wait_for_timeout(350)
        check('토글 OFF → 코디 얼굴 오버레이 제거', await page.locator('.look-face').count() == 0 and await page.get_attribute('#coordiFaceToggle', 'aria-checked') == 'false')
        await page.locator('#coordiFaceToggle').click()
        await page.wait_for_timeout(350)
        check('토글 ON 복귀 → 코디 얼굴 오버레이 재적용', await page.locator('.look-face').count() == 2 and await page.get_attribute('#coordiFaceToggle', 'aria-checked') == 'true')
        await settle(page)
        await page.screenshot(path=f'{OUT}/fiton-coordi-winter.png')

        # 상세(아이템·쇼핑 링크) 스크린샷
        await first.locator('.items').scroll_into_view_if_needed()
        await page.evaluate('window.scrollBy(0, 120)')
        await settle(page)
        await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/fiton-detail-shop.png')

        # ── 6. 필터 동작 ──
        await page.evaluate('window.scrollTo(0,0)')
        await page.click('.chip[data-situation="date"]')
        await page.wait_for_timeout(250)
        check('상황=데이트 → 1개', await page.locator('.look-card').count() == 1)
        t_date = await page.locator('.look-card h3').first.inner_text()
        check('데이트 코디 = 차콜 롱코트', '차콜 롱코트' in t_date, t_date)
        await page.click('.chip[data-situation="work"]')
        await page.wait_for_timeout(250)
        t_work = await page.locator('.look-card h3').first.inner_text()
        check('상황=출근 → 1개 · 발마칸 코트', await page.locator('.look-card').count() == 1 and '발마칸' in t_work, t_work)
        await page.click('.chip[data-season="spring"]')
        await page.wait_for_timeout(300)
        img_s = await page.locator('.look-card img').first.get_attribute('src')
        check('계절=봄 → 봄 코디 사진', 'spring' in (img_s or ''), img_s)
        await page.click('#view .seg-btn[data-gender="f"]')
        await page.wait_for_timeout(400)
        img_f = await page.locator('.look-card img').first.get_attribute('src')
        check('여성 전환 → 여성 봄 코디', 'f-spring' in (img_f or ''), img_f)
        hair_f = await page.locator('.look-card h3').first.inner_text()
        check('여성 코디 제목 변경', '트렌치' in hair_f or '블레이저' in hair_f, hair_f)
        await page.click('.chip[data-season="winter"]')
        await page.click('.chip[data-situation="all"]')
        await page.wait_for_timeout(300)
        await page.click('#view .seg-btn[data-gender="m"]')
        await page.wait_for_timeout(300)
        check('남성 겨울 전체 복귀 2개', await page.locator('.look-card').count() == 2)

        # ── 7. 찜 저장·새로고침 유지 ──
        await page.locator('.look-card .heart').first.click()
        await page.wait_for_timeout(200)
        check('찜 하트 활성', await page.locator('.look-card .heart').first.get_attribute('aria-pressed') == 'true')
        await page.reload(wait_until='load')
        await page.wait_for_timeout(400)
        check('새로고침 후 프로필 유지(남성·175·70)', await page.locator('#view .seg-btn[data-gender="m"].is-active').count() == 1 and await page.input_value('#heightNum') == '175')
        check('새로고침 후 얼굴 사진 유지', await page.locator('.face-slot.has-photo img').count() == 1)
        check('새로고침 후 얼굴 조절값 유지(120% / -1 / 0)', await page.input_value('#faceScale') == '120' and await page.input_value('#faceDy') == '-1' and await page.input_value('#faceDx') == '0', f"{await page.input_value('#faceScale')}/{await page.input_value('#faceDy')}/{await page.input_value('#faceDx')}")
        check('찜 배지 1', (await page.inner_text('#savedBadge')).strip() == '1')
        await page.click('.tab[data-tab="saved"]')
        await page.wait_for_timeout(400)
        check('찜 탭에 1개', await page.locator('.saved-card').count() == 1)
        check('찜 카드 쇼핑 링크', await page.locator('.saved-card .shop-link').count() == 15)
        cph2 = [await page.locator('.saved-card .shop-link').nth(i).get_attribute('href') for i in range(2, 15, 3)]
        check('찜 카드 쿠팡 제휴 링크 유지', len(cph2) == 5 and all('lptag=AF1925764' in h for h in cph2))
        check('찜 탭 체형 요약', '남성 · 175cm · 70kg' in (await page.inner_text('.profile-summary')))
        await settle(page)
        await page.screenshot(path=f'{OUT}/fiton-saved.png')
        await page.click('.saved-card .btn-ghost')
        await page.wait_for_timeout(300)
        check('찜 삭제 → 빈 상태', await page.locator('.saved-card').count() == 0 and await page.locator('.empty').count() == 1)
        # 다시 찜
        await page.click('.tab[data-tab="coordi"]')
        await page.wait_for_timeout(400)
        await page.locator('.look-card .heart').first.click()
        await page.wait_for_timeout(200)

        # ── 8. 피팅 탭 ──
        await page.locator('.look-card [data-action="fit-look"]').first.click()
        await page.wait_for_timeout(500)
        check('피팅 탭 활성', await page.locator('.tab[data-tab="fitting"].is-active').count() == 1)
        notice = await page.inner_text('.notice-card')
        check('오픈 준비 중 안내', '오픈 준비 중' in notice)
        check('무료 2장·유료 크레딧·즉시 삭제 안내', '무료 체험 2장' in notice and '유료 크레딧' in notice and '즉시 삭제' in notice)
        check('비교 보기: 내 얼굴 + 코디 2장', await page.locator('.compare-grid .compare-frame img').count() == 2)
        check('비교 보기 헤어 제안', '어울리는 헤어' in (await page.inner_text('.hair-mini')))
        await settle(page)
        await page.screenshot(path=f'{OUT}/fiton-fitting.png')
        await page.locator('.compare-card').scroll_into_view_if_needed()
        await page.evaluate('window.scrollBy(0, -70)')
        await page.wait_for_timeout(250)
        await page.screenshot(path=f'{OUT}/fiton-fitting-compare.png')
        # 코디 선택 바꾸기
        title_before = (await page.inner_text('.compare-info strong')).strip()
        await page.locator('.pick').nth(1).click()
        await page.wait_for_timeout(300)
        title_after = (await page.inner_text('.compare-info strong')).strip()
        check('코디 선택 변경', title_before != title_after, f'{title_before} → {title_after}')
        check('선택 코디 활성 표시', await page.locator('.pick.is-active').count() == 1)
        # 비교 이미지 저장
        async with page.expect_download(timeout=8000) as dl_info:
            await page.click('[data-action="save-compare"]')
        dl = await dl_info.value
        dl_path = '/workspace/work_fiton/compare-download.png'
        await dl.save_as(dl_path)
        check('비교 이미지 PNG 다운로드', dl.suggested_filename.endswith('.png') and os.path.getsize(dl_path) > 10000, f'{dl.suggested_filename} {os.path.getsize(dl_path)}B')
        from PIL import Image
        im = Image.open(dl_path)
        check('비교 이미지 크기 1080×1620', im.size == (1080, 1620), str(im.size))

        # 알림 신청
        await page.fill('#notifyEmail', 'bad-email')
        await page.click('[data-action="save-notify"]')
        await page.wait_for_timeout(150)
        st = await page.inner_text('#notifyStatus')
        check('알림: 잘못된 이메일 안내', '이메일' in st and '정확히' in st, st)
        await page.fill('#notifyEmail', 'kiyoung@example.com')
        await page.click('.interest-chip[data-interest="무료 2장 체험"]')
        await page.click('.interest-chip[data-interest="헤어 추천"]')
        await page.click('[data-action="save-notify"]')
        await page.wait_for_timeout(200)
        st2 = await page.inner_text('#notifyStatus')
        check('알림: 기기 저장 안내(가짜 전송 아님)', '이 기기에' in st2 and '서버로 보내지' in st2, st2)
        saved_notify = await page.evaluate("() => localStorage.getItem('fiton.notify.v1')")
        check('알림 신청 localStorage 저장', saved_notify and 'kiyoung@example.com' in saved_notify and '헤어 추천' in saved_notify, (saved_notify or '')[:120])
        check('알림 저장 박스 노출', 'kiyoung@example.com' in (await page.inner_text('#notifySaved')))
        check('API 단가 참고 섹션', '$0.02' in (await page.inner_text('#view')) and 'API 단가 참고' in (await page.inner_text('#view')))
        # 스크롤 아래 알림/단가 스크린샷
        await page.locator('.price-card, section.card:has-text("API 단가 참고")').last.scroll_into_view_if_needed()
        await settle(page)
        await page.wait_for_timeout(200)
        await page.screenshot(path=f'{OUT}/fiton-fitting-notify.png')

        # 새로고침 후 알림 유지
        await page.reload(wait_until='load')
        await page.wait_for_timeout(400)
        await page.click('.tab[data-tab="fitting"]')
        await page.wait_for_timeout(400)
        check('새로고침 후 알림 신청 유지', 'kiyoung@example.com' in (await page.inner_text('#notifySaved')))
        check('새로고침 후 선택 코디 유지', (await page.inner_text('.compare-info strong')).strip() == title_after)

        # 사진 삭제
        await page.click('.tab[data-tab="body"]')
        await page.wait_for_timeout(300)
        await page.click('[data-action="delete-photo"]')
        await page.wait_for_timeout(300)
        check('얼굴 사진 삭제 → 빈 프레임', await page.locator('.face-slot.has-photo').count() == 0 and await page.evaluate("() => localStorage.getItem('fiton.photo.v1') === null"))

        # 콘솔 오류
        # (방문자 카운터·CDN 등 외부 네트워크 실패는 앱 오류 아님)
        console_errs = [e for e in errors if 'abacus' not in str(e).lower()]
        check('콘솔 오류 0', len(console_errs) == 0, console_errs[:3])
        check('pageerror 0', len([e for e in errors if e[0] == 'pageerror']) == 0, [e for e in errors if e[0] == 'pageerror'][:3])
        print('  network >=400/failed:', net[:8])

        results['errors'] = errors
        await browser.close()
    if srv: srv.shutdown()

    ok = sum(1 for c in results['checks'] if c['ok'])
    print(f"\n결과: {ok}/{len(results['checks'])} 통과")
    fails = [c for c in results['checks'] if not c['ok']]
    if fails:
        print('실패:', json.dumps(fails, ensure_ascii=False, indent=1))
    return 0 if not fails else 1

if __name__ == '__main__':
    sys.exit(asyncio.run(run()))
