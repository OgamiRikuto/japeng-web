# 第1章：このサイトについて

## 1.1 研究実験の概要と目的
この Web サイトは、プログラミング言語 **JapEng** を環境構築なしでブラウザ上から直接体験・学習できる実験用プレイグラウンドです。
インストール作業なしで、日本語と英語のどちらの記法でもプログラムを書いて実行できます。

## 1.2 画面の使い方（3つの表示モード）
次の「2. 解説＆実行」ページでは、上部の切り替えボタンから作業スタイルに合わせて画面を切り替えられます。

- **📖 解説を読む**：左の目次を使いながら、テキストや文法解説をじっくり読むモードです。
- **📑 解説しながら書く**：左に解説、右にエディタと実行結果を並べる基本モードです。不要な側は「縮小」ボタンで細くたためます。
- **💻 自由に書く**：解説をすべて隠し、エディタと実行結果だけを画面いっぱいに広げるモードです。

> **ポイント：** 解説の中にあるサンプルコード枠の右上「エディタに送る ▶」を押すと、コードの入力と言語（`.jje` / `.je`）の切り替えが自動で行われます。

# 第2章：JapEng ってどんな言語？

## 2.1 日本語と英語のどちらでも書ける
JapEng は、**日本語の自然な語順・記号** と **英語のプログラム記法** を内部でまったく同じ構造（共通中間表現）に変換して実行する静的型付け言語です。

| 言語モード | 拡張子 | 文の終わり | 文字列 | ブロック（処理のまとまり） |
| --- | --- | --- | --- | --- |
| 日本語 | `.jje` | `。` | `「 」` | `『 』` |
| 英語 | `.je` | `;` | `" "` | `[ ]` |

## 2.2 この体験環境での制限事項
初学者が手続き的な処理（出力・変数・条件分岐・繰り返し・リスト操作）に集中できるよう、ブラウザ版では以下の仕様になっています。

1. **クラス定義の制限**：新しいクラスを作る機能（`.cd` / `.jcd`）は使用できません。オブジェクト指向の書き方は「3. 発展・環境構築」ページで紹介しています。
2. **変数の不変性**：一度宣言した変数への再代入はできません（計算結果は新しい変数に格納します）。
3. **GUI 描画の制限**：ウィンドウを開く `gui` モジュールはデスクトップ版専用のため無効化されています。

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
