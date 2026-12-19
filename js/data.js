/* 핏ON — 코디·헤어·체형 데이터 */
(function () {
  var SEASONS = [
    { id: 'spring', label: '봄', en: 'SPRING' },
    { id: 'summer', label: '여름', en: 'SUMMER' },
    { id: 'autumn', label: '가을', en: 'AUTUMN' },
    { id: 'winter', label: '겨울', en: 'WINTER' }
  ];

  var SITUATIONS = [
    { id: 'all', label: '전체' },
    { id: 'casual', label: '캐주얼' },
    { id: 'work', label: '출근' },
    { id: 'date', label: '데이트' },
    { id: 'formal', label: '하객·격식' }
  ];

  /* 체형 분류 — BMI 기반 추정 (근육량은 구분하지 못함) */
  var BODY_TYPES = {
    slim: {
      id: 'slim', label: '슬림',
      summary: '군살 없이 마른 편이에요. 어깨와 상체에 자연스러운 볼륨을 더해 주면 훨씬 균형 있어 보여요.',
      guide: [
        '어깨선을 살리는 세미오버 핏 아우터로 볼륨을 더해요',
        '세로로 떨어지는 롱코트보다 적당한 두께의 니트·트러커 재킷이 잘 맞아요',
        '셔츠 + 니트 레이어드로 상체에 자연스러운 두께감을 줘요'
      ]
    },
    standard: {
      id: 'standard', label: '표준',
      summary: '대부분의 핏이 잘 어울리는 균형 잡힌 체형이에요. 허리선만 살리면 어떤 스타일도 소화해요.',
      guide: [
        '허리선을 살리는 테이퍼드·스트레이트 실루엣으로 비율을 강조해요',
        '어깨가 과하게 떨어지는 빅 오버핏보다 딱 맞는 세미오버 핏이 세련돼 보여요',
        '상의는 밝은 컬러, 하의는 어두운 컬러로 무게중심을 잡아요'
      ]
    },
    athletic: {
      id: 'athletic', label: '슬림탄탄·근육형',
      summary: '상체에 탄탄한 볼륨이 있는 편이에요(BMI는 근육량을 구분하지 못해 실제 근육형은 더 낮게 나올 수 있어요).',
      guide: [
        '어깨·가슴을 살리는 블레이저·트러커 재킷이 잘 어울려요',
        '과하게 넓은 오버핏은 피하고, 허리를 잡아주는 스트레이트 핏을 선택해요',
        '단추를 여닫을 수 있는 니트·재킷으로 라인을 정리해요'
      ]
    },
    volume: {
      id: 'volume', label: '볼륨·체격 있음',
      summary: '체격이 있는 편이에요. 실루엣을 세로로 길게 만드는 것이 스타일링의 핵심이에요.',
      guide: [
        '어두운 컬러의 싱글 롱코트·세미오버 재킷으로 라인을 정리해요',
        '상의는 어깨선이 딱 떨어지는 핏, 하의는 흐르는 소재의 스트레이트·와이드 핏을 골라요',
        'V넥·셔츠 오픈 카라로 목선을 길게 보여 주면 얼굴도 작아 보여요'
      ]
    }
  };

  /* 실사 모델 코디 16종 — 4계절 × 남/여 × 2룩 (캐주얼·데이트 / 출근·격식) */
  var LOOKS = [
    /* ───────────── 남성 · 겨울 ───────────── */
    {
      id: 'm-winter-a', gender: 'm', season: 'winter', situations: ['casual', 'date'],
      title: '차콜 롱코트 & 캐시미어 터틀넥',
      image: 'assets/models/m-winter-a.jpg',
      bodyTags: ['슬림', '표준'],
      bodyNote: '세로로 떨어지는 롱코트 실루엣이 키를 살리고, 터틀넥이 목선을 단정하게 잡아줘요.',
      items: [
        { part: '아우터', name: '차콜 멜턴 더블 롱코트', kw: '남자 겨울 차콜 멜턴 더블 롱코트 세미오버' },
        { part: '상의', name: '아이보리 캐시미어 터틀넥 니트', kw: '남자 아이보리 캐시미어 터틀넥 니트' },
        { part: '하의', name: '다크그레이 울 테이퍼드 슬랙스', kw: '남자 다크그레이 울 테이퍼드 슬랙스' },
        { part: '신발', name: '블랙 레더 첼시 부츠', kw: '남자 블랙 레더 첼시 부츠' },
        { part: '포인트', name: '그레이 체크 울 머플러', kw: '남자 그레이 체크 울 머플러' }
      ],
      hair: [
        { name: '내추럴 콤마 헤어', desc: '앞머리를 6:4로 가른 뒤 S자로 넘기는 스타일. 이마가 살짝 보여 답답해 보이지 않아요.', face: '둥근형 · 계란형', level: '보통' },
        { name: '쉐도우 펌 댄디컷', desc: '옆·뒤를 짧게 정리하고 윗머리에 볼륨을 살려 부드럽게 넘긴 셋팅펌.', face: '각진형 · 긴 얼굴', level: '보통' }
      ]
    },
    {
      id: 'm-winter-b', gender: 'm', season: 'winter', situations: ['work', 'formal'],
      title: '네이비 발마칸 코트 & 니트 베스트',
      image: 'assets/models/m-winter-b.jpg',
      bodyTags: ['표준', '슬림탄탄·근육형'],
      bodyNote: '발마칸 코트의 라글란 소매가 어깨선을 부드럽게 이어줘 어떤 체형에도 안정적이에요.',
      items: [
        { part: '아우터', name: '네이비 캐시미어 블렌드 발마칸 코트', kw: '남자 네이비 발마칸 코트 캐시미어' },
        { part: '상의', name: '화이트 옥스퍼드 셔츠 & 네이비 V넥 니트 베스트', kw: '남자 화이트 옥스퍼드 셔츠 네이비 니트 베스트' },
        { part: '하의', name: '차콜 스트레이트 정장 슬랙스', kw: '남자 차콜 스트레이트 정장 슬랙스' },
        { part: '신발', name: '블랙 레더 더비 슈즈', kw: '남자 블랙 레더 더비슈즈' },
        { part: '포인트', name: '브라운 가죽 벨트', kw: '남자 브라운 가죽 벨트' }
      ],
      hair: [
        { name: '클래식 사이드 파트', desc: '옆머리를 단정히 눌러 주고 윗머리를 옆으로 깔끔하게 넘긴 스타일. 셔츠·코트와 잘 어울려요.', face: '계란형 · 긴 얼굴', level: '쉬움' },
        { name: '소프트 댄디컷', desc: '앞머리를 살짝 내려 이마를 부드럽게 덮는 댄디컷. 격식 있는 자리에서도 부담 없어요.', face: '둥근형 · 각진형', level: '쉬움' }
      ]
    },

    /* ───────────── 남성 · 봄 ───────────── */
    {
      id: 'm-spring-a', gender: 'm', season: 'spring', situations: ['casual', 'date'],
      title: '베이지 트러커 재킷 & 스트레이트 데님',
      image: 'assets/models/m-spring-a.jpg',
      bodyTags: ['슬림', '표준'],
      bodyNote: '짧은 기장의 트러커 재킷이 허리선을 올려 다리가 길어 보여요.',
      items: [
        { part: '아우터', name: '베이지 코튼 트러커 재킷', kw: '남자 봄 베이지 트러커 재킷' },
        { part: '상의', name: '화이트 크루넥 반팔 티셔츠', kw: '남자 화이트 크루넥 반팔티' },
        { part: '하의', name: '연청 스트레이트 데님', kw: '남자 연청 스트레이트 핏 데님' },
        { part: '신발', name: '화이트 레더 스니커즈', kw: '남자 화이트 레더 스니커즈' },
        { part: '포인트', name: '네이비 캔버스 토트백', kw: '남자 네이비 캔버스 토트백' }
      ],
      hair: [
        { name: '소프트 투블럭', desc: '옆·뒤를 깔끔하게 정리하고 앞머리를 자연스럽게 내린 캐주얼 기본형.', face: '둥근형 · 계란형', level: '쉬움' },
        { name: '시스루 댄디', desc: '앞머리를 얇게 내려 이마를 살짝 가리는 가벼운 질감. 봄빛에 부드러운 인상.', face: '긴 얼굴 · 각진형', level: '보통' }
      ]
    },
    {
      id: 'm-spring-b', gender: 'm', season: 'spring', situations: ['work', 'formal'],
      title: '라이트 그레이 블레이저 & 화이트 셔츠',
      image: 'assets/models/m-spring-b.jpg',
      bodyTags: ['표준', '슬림탄탄·근육형'],
      bodyNote: '싱글 블레이저의 깔끔한 어깨선이 상체를 단정하게 잡아줘요.',
      items: [
        { part: '아우터', name: '라이트 그레이 싱글 블레이저', kw: '남자 라이트 그레이 싱글 블레이저' },
        { part: '상의', name: '화이트 드레스 셔츠', kw: '남자 화이트 드레스 셔츠' },
        { part: '하의', name: '미드그레이 울 슬랙스', kw: '남자 미드그레이 울 슬랙스' },
        { part: '신발', name: '브라운 레더 더비 슈즈', kw: '남자 브라운 레더 더비슈즈' },
        { part: '포인트', name: '실버 메탈 손목시계', kw: '남자 실버 메탈 손목시계' }
      ],
      hair: [
        { name: '클린 사이드 스웹', desc: '가르마를 타고 옆으로 넘긴 단정한 스타일. 블레이저와 셔츠 조합에 가장 무난해요.', face: '계란형 · 각진형', level: '쉬움' },
        { name: '내추럴 콤마 헤어', desc: '윗머리에 볼륨을 살려 부드럽게 넘긴 스타일. 과하지 않게 세련돼 보여요.', face: '둥근형 · 긴 얼굴', level: '보통' }
      ]
    },

    /* ───────────── 남성 · 여름 ───────────── */
    {
      id: 'm-summer-a', gender: 'm', season: 'summer', situations: ['casual', 'date'],
      title: '네이비 린넨 셔츠 & 아이보리 린넨 팬츠',
      image: 'assets/models/m-summer-a.jpg',
      bodyTags: ['표준', '볼륨·체격 있음'],
      bodyNote: '여유 있는 린넨 셔츠와 와이드 팬츠가 체격을 자연스럽게 감춰줘요.',
      items: [
        { part: '아우터', name: '네이비 린넨 오버셔츠', kw: '남자 여름 네이비 린넨 오버셔츠' },
        { part: '상의', name: '화이트 코튼 티셔츠', kw: '남자 화이트 코튼 티셔츠' },
        { part: '하의', name: '아이보리 린넨 와이드 팬츠', kw: '남자 아이보리 린넨 와이드 팬츠' },
        { part: '신발', name: '브라운 레더 슬라이드', kw: '남자 브라운 레더 슬라이드 샌들' },
        { part: '포인트', name: '베이지 캔버스 토트백', kw: '남자 베이지 캔버스 토트백' }
      ],
      hair: [
        { name: '리프 컷', desc: '짧게 정리한 앞머리 가르마 스타일. 땀에 붙지 않아 시원해 보여요.', face: '둥근형 · 계란형', level: '쉬움' },
        { name: '내추럴 소프트 롤', desc: '앞머리를 가볍게 말아 올린 짧은 웨이브. 린넨 셔츠와 여유로운 느낌이에요.', face: '각진형 · 긴 얼굴', level: '보통' }
      ]
    },
    {
      id: 'm-summer-b', gender: 'm', season: 'summer', situations: ['work', 'formal'],
      title: '네이비 쿨 셋업 & 오픈카라 셔츠',
      image: 'assets/models/m-summer-b.jpg',
      bodyTags: ['표준', '슬림탄탄·근육형'],
      bodyNote: '가벼운 구조의 셋업 수트가 더운 날에도 단정한 실루엣을 유지해줘요.',
      items: [
        { part: '아우터', name: '네이비 라이트 쿨 셋업 재킷', kw: '남자 여름 네이비 쿨 셋업 자켓' },
        { part: '상의', name: '화이트 오픈카라 셔츠', kw: '남자 화이트 오픈카라 셔츠' },
        { part: '하의', name: '네이비 셋업 슬랙스', kw: '남자 여름 네이비 슬랙스' },
        { part: '신발', name: '블랙 레더 로퍼', kw: '남자 블랙 레더 로퍼' },
        { part: '포인트', name: '네이비 가죽 벨트', kw: '남자 네이비 가죽 벨트' }
      ],
      hair: [
        { name: '아이스 컷', desc: '옆·뒤를 짧게 치고 앞머리를 가볍게 올린 시원한 스타일. 여름 출근룩에 잘 어울려요.', face: '둥근형 · 각진형', level: '쉬움' },
        { name: '클래식 사이드 파트', desc: '단정하게 옆으로 넘긴 스타일. 셋업 수트와 가장 깔끔한 조합이에요.', face: '계란형 · 긴 얼굴', level: '쉬움' }
      ]
    },

    /* ───────────── 남성 · 가을 ───────────── */
    {
      id: 'm-autumn-a', gender: 'm', season: 'autumn', situations: ['casual', 'date'],
      title: '브라운 스웨이드 봄버 & 와이드 데님',
      image: 'assets/models/m-autumn-a.jpg',
      bodyTags: ['슬림', '표준'],
      bodyNote: '스웨이드 봄버의 적당한 여유가 어깨를 넓어 보이게 하고, 와이드 데님이 균형을 잡아줘요.',
      items: [
        { part: '아우터', name: '브라운 스웨이드 봄버 재킷', kw: '남자 가을 브라운 스웨이드 봄버 재킷' },
        { part: '상의', name: '크림 헤비웨이트 티셔츠', kw: '남자 크림 헤비웨이트 티셔츠' },
        { part: '하의', name: '다크 인디고 와이드 데님', kw: '남자 다크인디고 와이드 데님' },
        { part: '신발', name: '토바코 스웨이드 첼시 부츠', kw: '남자 토바코 스웨이드 첼시부츠' },
        { part: '포인트', name: '브라운 레더 크로스백', kw: '남자 브라운 레더 크로스백' }
      ],
      hair: [
        { name: '쉐도우 펌 댄디컷', desc: '윗머리에 볼륨을 살린 부드러운 댄디컷. 스웨이드 재킷의 가을 감성과 잘 맞아요.', face: '각진형 · 긴 얼굴', level: '보통' },
        { name: '내추럴 콤마 헤어', desc: '6:4로 가른 콤마 헤어. 깔끔하면서도 캐주얼한 인상이에요.', face: '둥근형 · 계란형', level: '보통' }
      ]
    },
    {
      id: 'm-autumn-b', gender: 'm', season: 'autumn', situations: ['work', 'formal'],
      title: '카멜 싱글 코트 & 차콜 니트',
      image: 'assets/models/m-autumn-b.jpg',
      bodyTags: ['표준', '볼륨·체격 있음'],
      bodyNote: '허벅지까지 오는 카멜 코트가 세로선을 만들어 체격이 있어도 슬림해 보여요.',
      items: [
        { part: '아우터', name: '카멜 울 싱글 코트', kw: '남자 가을 카멜 울 싱글 코트' },
        { part: '상의', name: '화이트 셔츠 & 차콜 크루넥 니트', kw: '남자 차콜 크루넥 니트 화이트 셔츠' },
        { part: '하의', name: '차콜 스트레이트 슬랙스', kw: '남자 차콜 스트레이트 슬랙스' },
        { part: '신발', name: '브라운 레더 더비 슈즈', kw: '남자 브라운 레더 더비슈즈' },
        { part: '포인트', name: '다크브라운 가죽 벨트', kw: '남자 다크브라운 가죽 벨트' }
      ],
      hair: [
        { name: '클래식 사이드 파트', desc: '옆으로 깔끔하게 넘긴 스타일. 싱글 코트와 잘 어울리는 성숙한 인상이에요.', face: '계란형 · 긴 얼굴', level: '쉬움' },
        { name: '소프트 댄디컷', desc: '앞머리를 부드럽게 내린 댄디컷. 격식과 캐주얼 사이의 균형이에요.', face: '둥근형 · 각진형', level: '쉬움' }
      ]
    },

    /* ───────────── 여성 · 겨울 ───────────── */
    {
      id: 'f-winter-a', gender: 'f', season: 'winter', situations: ['casual', 'date'],
      title: '카멜 벨트 롱코트 & 니트 스커트',
      image: 'assets/models/f-winter-a.jpg',
      bodyTags: ['슬림', '표준'],
      bodyNote: '벨트로 허리선을 강조한 카멜 롱코트가 8등신 비율을 만들어줘요.',
      items: [
        { part: '아우터', name: '카멜 핸드메이드 벨트 롱코트', kw: '여자 겨울 카멜 핸드메이드 벨트 롱코트' },
        { part: '상의', name: '크림 하이넥 니트', kw: '여자 크림 하이넥 니트' },
        { part: '하의', name: '블랙 니트 미디 스커트', kw: '여자 블랙 니트 미디 스커트' },
        { part: '신발', name: '블랙 레더 앵클 부츠', kw: '여자 블랙 레더 앵클부츠' },
        { part: '포인트', name: '버건디 울 머플러', kw: '여자 버건디 울 머플러' }
      ],
      hair: [
        { name: '미디 레이어드 웨이브', desc: '어깨 아래까지 오는 긴 웨이브. 코트 안에 자연스럽게 어우러져 여성스러워요.', face: '둥근형 · 계란형', level: '보통' },
        { name: '벽 커튼뱅 미디', desc: '앞머리를 양옆으로 갈라 넣은 커튼뱅. 볼살을 부드럽게 감춰줘요.', face: '둥근형 · 각진형', level: '보통' }
      ]
    },
    {
      id: 'f-winter-b', gender: 'f', season: 'winter', situations: ['work', 'formal'],
      title: '차콜 더블 롱코트 & 실크 블라우스',
      image: 'assets/models/f-winter-b.jpg',
      bodyTags: ['표준', '슬림탄탄·근육형'],
      bodyNote: '더블 버튼 롱코트의 깔끔한 라인이 상체를 단정하게 만들어줘요.',
      items: [
        { part: '아우터', name: '차콜 더블 버튼 롱코트', kw: '여자 겨울 차콜 더블버튼 롱코트' },
        { part: '상의', name: '화이트 실크 블라우스', kw: '여자 화이트 실크 블라우스' },
        { part: '하의', name: '블랙 부츠컷 슬랙스', kw: '여자 블랙 부츠컷 슬랙스' },
        { part: '신발', name: '블랙 레더 로퍼', kw: '여자 블랙 레더 로퍼' },
        { part: '포인트', name: '골드 미니 이어링', kw: '여자 골드 미니 이어링' }
      ],
      hair: [
        { name: '단정한 로우 번', desc: '목선이 드러나게 낮게 묶은 번 스타일. 코트와 블라우스를 깔끔하게 살려줘요.', face: '계란형 · 긴 얼굴', level: '보통' },
        { name: '클래식 미디 뱅', desc: '미디 길이에 자연스러운 앞머리를 더한 단정한 스타일이에요.', face: '긴 얼굴 · 각진형', level: '쉬움' }
      ]
    },

    /* ───────────── 여성 · 봄 ───────────── */
    {
      id: 'f-spring-a', gender: 'f', season: 'spring', situations: ['casual', 'date'],
      title: '아이보리 크롭 트렌치 & 연청 데님',
      image: 'assets/models/f-spring-a.jpg',
      bodyTags: ['슬림', '표준'],
      bodyNote: '짧은 트렌치가 허리선을 올려 다리가 길어 보여요.',
      items: [
        { part: '아우터', name: '아이보리 크롭 트렌치 재킷', kw: '여자 봄 아이보리 크롭 트렌치 재킷' },
        { part: '상의', name: '화이트 라운드 니트', kw: '여자 화이트 라운드 니트' },
        { part: '하의', name: '연청 스트레이트 데님', kw: '여자 연청 스트레이트 데님' },
        { part: '신발', name: '화이트 레더 스니커즈', kw: '여자 화이트 레더 스니커즈' },
        { part: '포인트', name: '베이지 미니 크로스백', kw: '여자 베이지 미니 크로스백' }
      ],
      hair: [
        { name: '내추럴 미디 웨이브', desc: '어깨선 정도 길이에 자연스러운 웨이브를 넣은 스타일. 봄 캐주얼에 산뜻해요.', face: '둥근형 · 계란형', level: '보통' },
        { name: '러블리 풀뱅 미디', desc: '앞머리를 살짝 내린 미디 길이 스타일. 동안 이미지를 살려줘요.', face: '긴 얼굴 · 각진형', level: '쉬움' }
      ]
    },
    {
      id: 'f-spring-b', gender: 'f', season: 'spring', situations: ['work', 'formal'],
      title: '베이지 린넨 블레이저 & 슬랙스',
      image: 'assets/models/f-spring-b.jpg',
      bodyTags: ['표준', '슬림탄탄·근육형'],
      bodyNote: '자연스럽게 떨어지는 린넨 블레이저가 어깨와 허리선을 부드럽게 정리해줘요.',
      items: [
        { part: '아우터', name: '베이지 린넨 블레이저', kw: '여자 봄 베이지 린넨 블레이저' },
        { part: '상의', name: '화이트 셔츠 블라우스', kw: '여자 화이트 셔츠 블라우스' },
        { part: '하의', name: '베이지 스트레이트 슬랙스', kw: '여자 베이지 스트레이트 슬랙스' },
        { part: '신발', name: '브라운 레더 로퍼', kw: '여자 브라운 레더 로퍼' },
        { part: '포인트', name: '골드 이어링', kw: '여자 골드 이어링' }
      ],
      hair: [
        { name: '미디 레이어드 웨이브', desc: '어깨 아래 미디 웨이브. 블레이저 안에 자연스럽게 어울려요.', face: '둥근형 · 계란형', level: '보통' },
        { name: '단정한 로우 번', desc: '낮게 묶어 목선을 살린 스타일. 출근룩에 단정해요.', face: '계란형 · 긴 얼굴', level: '보통' }
      ]
    },

    /* ───────────── 여성 · 여름 ───────────── */
    {
      id: 'f-summer-a', gender: 'f', season: 'summer', situations: ['casual', 'date'],
      title: '린넨 셔츠 & 화이트 롱스커트',
      image: 'assets/models/f-summer-a.jpg',
      bodyTags: ['표준', '볼륨·체격 있음'],
      bodyNote: '흐르는 롱스커트가 하체를 자연스럽게 감춰줘 어떤 체형에도 편안해요.',
      items: [
        { part: '아우터', name: '라이트 블루 린넨 셔츠', kw: '여자 여름 라이트블루 린넨 셔츠' },
        { part: '상의', name: '화이트 슬리브리스', kw: '여자 화이트 슬리브리스' },
        { part: '하의', name: '화이트 린넨 롱스커트', kw: '여자 화이트 린넨 롱스커트' },
        { part: '신발', name: '브라운 레더 플랫 샌들', kw: '여자 브라운 레더 샌들' },
        { part: '포인트', name: '라탄 토트백', kw: '여자 라탄 토트백' }
      ],
      hair: [
        { name: '리프 미디컷', desc: '어깨 위로 떨어지는 짧은 미디. 시원하고 가벼운 여름 인상이에요.', face: '둥근형 · 계란형', level: '쉬움' },
        { name: '소프트 내추럴 롤', desc: '빗으로 말아 넘긴 자연스러운 웨이브. 린넨과 잘 어울려요.', face: '각진형 · 긴 얼굴', level: '보통' }
      ]
    },
    {
      id: 'f-summer-b', gender: 'f', season: 'summer', situations: ['work', 'formal'],
      title: '네이비 린넨 블레이저 & 미디 스커트',
      image: 'assets/models/f-summer-b.jpg',
      bodyTags: ['표준', '슬림탄탄·근육형'],
      bodyNote: '허리선이 잡힌 미디 스커트와 린넨 블레이저가 단정한 라인을 만들어줘요.',
      items: [
        { part: '아우터', name: '네이비 린넨 블레이저', kw: '여자 여름 네이비 린넨 블레이저' },
        { part: '상의', name: '화이트 반팔 블라우스', kw: '여자 화이트 반팔 블라우스' },
        { part: '하의', name: '네이비 미디 스커트', kw: '여자 네이비 미디 스커트' },
        { part: '신발', name: '블랙 슬링백 힐', kw: '여자 블랙 슬링백 힐' },
        { part: '포인트', name: '골드 손목시계', kw: '여자 골드 손목시계' }
      ],
      hair: [
        { name: '시크한 로우 번', desc: '깔끔하게 넘긴 로우 번. 여름 출근룩에 시원한 인상이에요.', face: '계란형 · 각진형', level: '보통' },
        { name: '클래식 미디 뱅', desc: '미디 길이에 자연스러운 앞머리를 더한 단정한 스타일이에요.', face: '긴 얼굴 · 둥근형', level: '쉬움' }
      ]
    },

    /* ───────────── 여성 · 가을 ───────────── */
    {
      id: 'f-autumn-a', gender: 'f', season: 'autumn', situations: ['casual', 'date'],
      title: '버건디 가디건 & 플리츠 스커트',
      image: 'assets/models/f-autumn-a.jpg',
      bodyTags: ['슬림', '표준'],
      bodyNote: '주름이 자연스럽게 퍼지는 플리츠 스커트가 움직임을 가볍게 만들어줘요.',
      items: [
        { part: '아우터', name: '버건디 램스울 가디건', kw: '여자 가을 버건디 램스울 가디건' },
        { part: '상의', name: '아이보리 니트 탑', kw: '여자 아이보리 니트 탑' },
        { part: '하의', name: '다크 브라운 플리츠 미디 스커트', kw: '여자 다크브라운 플리츠 미디 스커트' },
        { part: '신발', name: '토바코 스웨이드 앵클 부츠', kw: '여자 토바코 스웨이드 앵클부츠' },
        { part: '포인트', name: '스웨이드 버킷백', kw: '여자 스웨이드 버킷백' }
      ],
      hair: [
        { name: '내추럴 미디 웨이브', desc: '어깨선 정도 길이에 자연스러운 웨이브. 가디건과 부드럽게 어울려요.', face: '둥근형 · 계란형', level: '보통' },
        { name: '벽 커튼뱅 미디', desc: '커튼뱅 앞머리로 볼살을 부드럽게 감싸주는 스타일이에요.', face: '둥근형 · 각진형', level: '보통' }
      ]
    },
    {
      id: 'f-autumn-b', gender: 'f', season: 'autumn', situations: ['work', 'formal'],
      title: '카멜 트위드 재킷 & 블랙 터틀넥',
      image: 'assets/models/f-autumn-b.jpg',
      bodyTags: ['표준', '볼륨·체격 있음'],
      bodyNote: '허리선이 잡힌 트위드 재킷이 상체를 단정하게 정리해줘요.',
      items: [
        { part: '아우터', name: '카멜 트위드 재킷', kw: '여자 가을 카멜 트위드 자켓' },
        { part: '상의', name: '블랙 터틀넥 니트', kw: '여자 블랙 터틀넥 니트' },
        { part: '하의', name: '차콜 스트레이트 슬랙스', kw: '여자 차콜 스트레이트 슬랙스' },
        { part: '신발', name: '블랙 레더 로퍼', kw: '여자 블랙 레더 로퍼' },
        { part: '포인트', name: '골드 체인 네크리스', kw: '여자 골드 체인 목걸이' }
      ],
      hair: [
        { name: '단정한 로우 번', desc: '목선이 드러나게 낮게 묶은 스타일. 터틀넥과 재킷을 깔끔하게 살려줘요.', face: '계란형 · 긴 얼굴', level: '보통' },
        { name: '소프트 미디컷', desc: '어깨선에 닿는 단정한 미디컷. 격식 있는 자리에도 어울려요.', face: '각진형 · 둥근형', level: '쉬움' }
      ]
    }
  ];

  /* 체형별 실사 모델 사진 — 남/여 × 슬림·표준·체격 있음 (무지 스튜디오 · 베이직 반팔+팬츠) */
  var BODY_PHOTOS = {
    m: { slim: 'assets/body/m_slim.jpg', standard: 'assets/body/m_standard.jpg', broad: 'assets/body/m_broad.jpg' },
    f: { slim: 'assets/body/f_slim.jpg', standard: 'assets/body/f_standard.jpg', broad: 'assets/body/f_broad.jpg' }
  };
  var BODY_PHOTO_KINDS = {
    slim: '슬림',
    standard: '표준',
    broad: '체격 있음'
  };

  /* 얼굴 오버레이 기준 위치 — 각 사진 얼굴 중심(x, y)과 얼굴 크기(w, h), 사진 대비 % */
  var FACE_ANCHORS = {
    'assets/body/f_broad.jpg': { x: 50.22, y: 14.85, w: 12.19, h: 11.95 },
    'assets/body/f_slim.jpg': { x: 50.03, y: 14.59, w: 10.74, h: 10.72 },
    'assets/body/f_standard.jpg': { x: 50.22, y: 14.63, w: 10.90, h: 10.73 },
    'assets/body/m_broad.jpg': { x: 50.24, y: 14.75, w: 11.54, h: 11.46 },
    'assets/body/m_slim.jpg': { x: 50.00, y: 14.70, w: 10.32, h: 10.35 },
    'assets/body/m_standard.jpg': { x: 49.84, y: 14.92, w: 10.18, h: 10.39 },
    'assets/models/f-autumn-a.jpg': { x: 50.06, y: 22.69, w: 8.65, h: 9.30 },
    'assets/models/f-autumn-b.jpg': { x: 49.93, y: 20.74, w: 8.86, h: 9.21 },
    'assets/models/f-spring-a.jpg': { x: 50.75, y: 23.10, w: 9.63, h: 9.54 },
    'assets/models/f-spring-b.jpg': { x: 49.46, y: 20.24, w: 8.82, h: 9.21 },
    'assets/models/f-summer-a.jpg': { x: 49.99, y: 19.69, w: 9.43, h: 9.74 },
    'assets/models/f-summer-b.jpg': { x: 49.36, y: 24.61, w: 8.12, h: 8.24 },
    'assets/models/f-winter-a.jpg': { x: 50.24, y: 25.30, w: 8.18, h: 8.69 },
    'assets/models/f-winter-b.jpg': { x: 49.54, y: 20.10, w: 8.93, h: 9.19 },
    'assets/models/m-autumn-a.jpg': { x: 49.22, y: 20.23, w: 9.04, h: 9.27 },
    'assets/models/m-autumn-b.jpg': { x: 48.99, y: 18.84, w: 9.42, h: 9.62 },
    'assets/models/m-spring-a.jpg': { x: 50.65, y: 21.14, w: 8.92, h: 8.95 },
    'assets/models/m-spring-b.jpg': { x: 49.73, y: 18.62, w: 9.07, h: 9.63 },
    'assets/models/m-summer-a.jpg': { x: 50.05, y: 20.48, w: 8.95, h: 8.81 },
    'assets/models/m-summer-b.jpg': { x: 49.08, y: 20.57, w: 8.97, h: 9.14 },
    'assets/models/m-winter-a.jpg': { x: 50.25, y: 22.20, w: 8.80, h: 7.94 },
    'assets/models/m-winter-b.jpg': { x: 50.90, y: 21.35, w: 8.49, h: 8.68 }
  };

  var SHOP_STORES = [
    { id: 'naver', label: '네이버쇼핑', build: function (q) { return 'https://search.shopping.naver.com/search/all?query=' + encodeURIComponent(q); } },
    { id: 'musinsa', label: '무신사', build: function (q) { return 'https://www.musinsa.com/search/musinsa/integration?q=' + encodeURIComponent(q); } },
    { id: 'coupang', label: '쿠팡', build: function (q) { return 'https://link.coupang.com/re/AFFSRP?pageKey=' + encodeURIComponent(q) + '&lptag=AF1925764'; } }
  ];

  window.FITON_DATA = {
    SEASONS: SEASONS,
    SITUATIONS: SITUATIONS,
    BODY_TYPES: BODY_TYPES,
    LOOKS: LOOKS,
    BODY_PHOTOS: BODY_PHOTOS,
    BODY_PHOTO_KINDS: BODY_PHOTO_KINDS,
    FACE_ANCHORS: FACE_ANCHORS,
    SHOP_STORES: SHOP_STORES
  };
})();
