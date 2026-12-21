---
title: "UEG : Unreal Engine Generate Tools for macOS - 맥 전용 언리얼 프로젝트 솔루션 생성 툴"
date: 2024-12-10
tags: ["Unreal Engine", "macOS", "도구"]
summary: ""
cover: "/blog/ueg-macos-project-generator/01.webp"
---
![UEG : Unreal Engine Generate Tools for macOS - 맥 전용 언리얼 프로젝트 솔루션 생성 툴 그림 1](/blog/ueg-macos-project-generator/02.webp)

언리얼 엔진은 윈도우에서 쓸때...<br>보통은 이렇게 "Generate Visual Studio project files"가 프로젝트 파일을 우클릭을 하면 나옵니다...

![UEG : Unreal Engine Generate Tools for macOS - 맥 전용 언리얼 프로젝트 솔루션 생성 툴 그림 2](/blog/ueg-macos-project-generator/03.webp)

근데 맥은 없더라구요...<br>그래서 가끔 소스코드가 에러난 채로 부서져 있는데 .sln파일이나, xcworkspace 파일이 없다면..<br>(그때 부터 소름 돋기 시작합니다.)

맥 얘네는 오류 로그를 볼새도 없이 로그 창이 닫히면서<br>에러나서 빌드에 실패했다는 메세지 달랑 하나만 보여주고서는<br>뭐하나 건지기가 힘듭니다.

(오죽하면 빌드할때 영상 찍어서 짧은 시간동안<br>오류메세지 보인거 캡쳐해서 그걸로 파일 일일히 뒤져가면서 코드 수정하고... 다시 빌드하고...)

그래서 손쉽게 접근 가능한 Generate 기능이 없는...<br>(있긴 한데 터미널 가서 손수 경로 입력하고.. 타자치고 해야하는데 귀찮음)<br>그래서 그냥 개발하다가 슬슬 열나길래 한번 만들어봤습니다.<br>(사실 그냥 윈도우를 쓰면 되는 건데..ㅎㅎ)

![UEG : Unreal Engine Generate Tools for macOS - 맥 전용 언리얼 프로젝트 솔루션 생성 툴 그림 3](/blog/ueg-macos-project-generator/04.webp)

일단 개발 자체는 xcode의 swift 언어와 storyboard를 사용해서 제작을 했고,<br>기존에 언리얼 엔진 폴더 자체에 있던 GenerateProjectFiles.sh를 그대로 사용했습니다.

다만, 언리얼 엔진 버전 별로 UE\_5.X 이렇게 나눠져 있는데,

```cpp
{
	"FileVersion": 3,
	"EngineAssociation": "5.4",
	"Category": "",
	"Description": "",
	"Modules": [
		{
			"Name": "TEST_Project",
			"Type": "Runtime",
			"LoadingPhase": "Default"
		}
	],
	"Plugins": [
		{
			"Name": "ModelingToolsEditorMode",
			"Enabled": true,
			"TargetAllowList": [
				"Editor"
			]
		}
	]
}
```

저희 프로젝트 파일(.uproject)의 내부 구조상 "EngineAssociation": "5.4"를 통해서<br>현재 사용중인 엔진 버전을 알 수 있습니다.

그래서 바로 자동으로 감지를 해서 해당 엔진 버전에 폴더에 들어가<br>해당 엔진에 맞는 GenerateProjectFiles.sh를 작동시키도록 했습니다<br>(근데 버전별로 차이가 크게 있는지는 저도 잘...)

![UEG : Unreal Engine Generate Tools for macOS - 맥 전용 언리얼 프로젝트 솔루션 생성 툴 그림 4](/blog/ueg-macos-project-generator/05.webp)

아무튼 오픈파일 버튼을 누르면 저렇게 파인더가 열려서 프로젝트 파일을 선택하고서,<br>다시 오픈 버튼을 누르면 알아서 잘 처리를 하다가 모든 처리가 끝나면 저렇게 로그가 나오도록 했습니다.<br>다만, 깃허브 소스 빌드로 사용중이신 분들께서는 따로 사용이 불가능 하실 수도 있으므로,<br>스위프트 코드를 따로 깃허브에 올려두었습니다.<br>추후에 업데이트가 필요하면 하는 걸로 해보겠습니다 :)

github 링크 :<br>[https://github.com/Parkyongseok1120/Unreal-Engine-Generate-for-Mac](https://github.com/Parkyongseok1120/Unreal-Engine-Generate-for-Mac)

UEG 툴 다운로드 링크 :<br>[https://github.com/Parkyongseok1120/Unreal-Engine-Generate-for-Mac/releases/tag/v1](https://github.com/Parkyongseok1120/Unreal-Engine-Generate-for-Mac/releases/tag/v1)

---

*이 글은 2024-12-10에 [티스토리](https://likeitit.tistory.com/166)에 처음 올렸습니다.*
