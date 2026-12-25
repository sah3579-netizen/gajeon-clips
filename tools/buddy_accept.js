// 받은 서로이웃 신청 한꺼번에 수락 (12/25 다섯 블로그에서 확인한 방법). 창이 호출이 끝난 뒤에 잡히므로 호출을 둘로 나눈다.
// 1) openTab('https://admin.blog.naver.com/BuddyInviteReceivedManage.naver?blogId=<블로그>') → input[name=targetBlogId] 수가 0이면 끝
//    → input._checkAll 첫 번째 클릭 → button._acceptMultiBuddy 첫 번째 클릭 → 호출 끝
// 2) 다음 호출: tabs 에서 /MultiAccept/ 창 → input[type=image] 클릭 → 2.5초 뒤 "N명과 서로이웃이 되었습니다" 확인 → buddy 탭만 닫기
// BuddyAccept 주소를 직접 열면 ERR_ABORTED 로 막힌다.
