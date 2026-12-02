# 3. 発展・ローカル開発環境（現在準備中）

> **工事中のお知らせ：** このページは現在準備中です。

一通り体験を終えましたら、研究評価のための事後アンケートへご協力をお願いいたします。

サンプルコードを1つおいておきます。
「猿でもシェイクスピアが書ける」を実際に検証するプログラムです。
`targetStr`に生成させたい文字列を入れることで、その文字列が生成されるのにどれくらいかかるのかがわかります。
(現実的な時間で終わるためには、2文字以内が推奨です。)
```je
import Queue;
import Random;

chars: String = "abcdefghijklmnopqrstuvwxyz ";
targetStr: String = "hi";

toIndexList: Function = [
    arg str: String;
    ret List<Integer>;
    result: List<Integer>;
    str.each [
        arg sIdx: Integer, sCh: String;
        chars.each [
            arg cIdx: Integer, cCh: String;
            if (sCh == cCh) [
                result.push(cIdx);
            ];
        ];
    ];
    return result;
];

isExactMatch: Function = [
    arg q: Queue<Integer>, target: List<Integer>;
    ret Boolean;
    matched: Boolean = true;
    target.each [
        arg idx: Integer, expected: Integer;
        if (q.peek(idx) != expected) [
            matched = false;
        ];
    ];
    return matched;
];

randomCharIndex: Function = [
    ret Integer;
    idx: Integer = Random.randint(0, chars.length - 1);
    chars[idx].print;
    return idx;
];

target: List<Integer> = toIndexList(targetStr);

base: Integer = 31;
mod: Integer = 1000000007;

targetHash: Integer = 0;
power: Integer = 1;

target.each [
    arg idx: Integer, code: Integer;
    targetHash = (targetHash * base + code) % mod;
    if (idx < target.length - 1) [
        power = (power * base) % mod;
    ];
];

q: Queue<Integer> = Queue<Integer>(8);
currentHash: Integer = 0;

target.length.repeat [
    code: Integer = randomCharIndex();
    q.push(code);
    currentHash = (currentHash * base + code) % mod;
];

steps: Integer = 0;
repeat (true) [
    steps += 1;

    if (currentHash == targetHash) [
        if (isExactMatch(q, target)) [
            break;
        ];
    ];

    oldCode: Integer = q.pop;
    newCode: Integer = randomCharIndex();
    q.push(newCode);

    currentHash = (currentHash - (oldCode * power) % mod + mod) % mod;
    currentHash = (currentHash * base + newCode) % mod;
];

"".println;
"完成! 試行回数: {steps}回".println;
return 0;
```
